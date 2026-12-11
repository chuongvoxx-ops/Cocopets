// (v495 JM) Jormungandr's model on the GPU (SwiftShader): every form draws in each mesh set, the shader compiles (no GL warnings),
// drawSpectral / drawParts / drawAnima draw, lowFx thins only cosmetics (the eight wings stay), free() leaves 0 buffers, repeated
// draw / free cycles do not grow the buffers, the 2D fallback draws without WebGL (also from a live pose), the 02e identity and the
// portrait. Costs per pass (SwiftShader: counts are real, times are not). usage: HTML=<test html> node tests/_jm-gl.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') errors.push('console: ' + m.text().slice(0, 600)); });
  await page.goto('file://' + path.resolve(process.cwd(), process.env.HTML || 'test-jm.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 90000 });
  const r = await page.evaluate(() => {
    window.__JM_GL = 1; const G = window.JORM_GL, out = { fails: [] }, ok = (c, m) => { if (!c) out.fails.push(m); };
    const A = window.__pp.ANIMAS ? window.__pp.ANIMAS.aquarius : (typeof ANIMAS !== 'undefined' ? ANIMAS.aquarius : null);
    if (A) { out.identity = [A.name, A.title, A.sign, A.el, A.finisher, A.no, A.forms.join('/')].join(' | '); ok(A.title === 'The World Serpent' && A.el === 'bubble' && A.floor === 17 && A.opp === 'leo' && A.gem === 'sapphire', 'identity kept'); }
    const cv = document.createElement('canvas'); cv.width = 390; cv.height = 844; document.body.appendChild(cv); const c = cv.getContext('2d');
    ok(G.usable(), 'usable'); G.ensure(true); G.ensure(false); out.tris = { full: G.nt, lod: G.ntL };
    const cost = (ev, o, S0) => { const S = Object.assign(G.idle(ev, 1), S0 || {}); c.clearRect(0, 0, 390, 844); const t0 = performance.now(), a = G.draw(c, 195, 600, 146, S, Object.assign({ tile: 47, still: true }, o)); return { ok: !!a, lod: a && a.lod, items: G.STATS.items, batches: G.STATS.batches, calls: G.STATS.calls, tris: G.STATS.tris, passes: G.STATS.passes, W: G.STATS.W, H: G.STATS.H, ms: Math.round(performance.now() - t0) }; };
    out.l1lod = cost(1, { lod: true }); out.l7lod = cost(7, { lod: true }); out.l7full = cost(7, { full: true });
    out.l7lodUlt = cost(7, { lod: true }, { wingShape: 'ult', reactorOpen: 1, nucleusRise: 0.6, nucleusScale: 2, pressure: 8, glow: 1 });
    // the risen nucleus far above the body: a second pass
    out.far = cost(7, { lod: true }, { reactorOpen: 1, nucleusRise: 4, nucleusScale: 7 }); ok(out.far.passes === 2, 'far nucleus -> 2 passes (' + out.far.passes + ')');
    // lowFx: fewer cosmetic parts, the same anatomy (eight wings, every vertebra)
    window.__pp.quickStart('Bot'); window.__pp.st.lowFx = true; out.l7low = cost(7, { lod: true }); const aL = G.solve(195, 600, 146, G.idle(7, 1), { tile: 47, lod: true }); window.__pp.st.lowFx = false;
    ok(out.l7low.tris < out.l7lod.tris, 'lowFx thins'); ok(aL.turb.length === 8 && aL.wTip.length === 8, 'lowFx keeps eight wings');
    const Ssp = G.idle(7, 1); ok(!!G.drawSpectral(c, 195, 600, 300, Ssp, { still: true }), 'spectral');
    ok(G.drawParts(c, [{ m: 'ring', X: 100, Y: 100, s: 30 }, { m: 'turbine', X: 200, Y: 100, s: 30 }, { m: 'lantern', X: 300, Y: 100, s: 20 }, { m: 'nucleus', X: 100, Y: 300, s: 20 }, { m: 'blade', X: 200, Y: 300, s: 40 }, { m: 'crystal', X: 300, Y: 300, s: 40 }, { m: 'frag', X: 300, Y: 400, s: 20 }]), 'parts');
    window.__pp.AnimaArt.draw(c, 'aquarius', 3, 195, 700, 200, 1, {}); const inst = { jmS: G.idle(4, 1) }; window.__pp.AnimaArt.draw(c, 'aquarius', 2, 195, 700, 200, 1, { inst, tile: 60 }); ok(inst.jmOut && inst.jmOut.reactor, 'drawAnima writes jmOut');
    // free: 0 buffers; three draw / free cycles: the same counts each time
    const counts = []; for (let i = 0; i < 3; i++) { cost(7, { lod: true }); cost(1, { full: true }); counts.push(G.gpuCount()); G.free(); counts.push(G.gpuCount()); }
    out.cycles = counts; ok(counts[1] === 0 && counts[3] === 0 && counts[5] === 0, 'free -> 0'); ok(counts[2] <= counts[0] && counts[4] === counts[2], 'no growth');
    // the 2D fallback without WebGL, at rest and from a live pose (a path, open jaw, pressure)
    window.__JM_GL = 0; ok(!G.usable(), 'off'); let e2 = null; try { window.__pp.AnimaArt.draw(c, 'aquarius', 3, 195, 700, 200, 1, {}); const P = []; for (let i = 0; i < 20; i++) P.push([-1.4 + Math.cos(i / 19 * 6.28) * 1.4, Math.sin(i / 19 * 6.28) * 1.4, 0.6]);
      window.__pp.AnimaArt.draw(c, 'aquarius', 1, 195, 700, 200, 1, { tile: 60, inst: { jmS: Object.assign(G.idle(1, 1), { path: P, pathMix: 1, fly: 2, jaw: 1, throat: 1, pressure: 5, reactorOpen: 1, wSpread: [0, 1, 0.5, 1, 1, 1, 0.2, 1] }) } }); } catch (e) { e2 = String(e); } ok(!e2, '2D fallback ' + e2);
    ok(!!G.solve(195, 600, 146, G.idle(7, 1), { tile: 47 }), 'solve without GL'); window.__JM_GL = 1;
    // the portrait and the collection picture
    try { const AP = window.__pp.AnimaPortrait || (typeof AnimaPortrait !== 'undefined' ? AnimaPortrait : null); if (AP) { const pc = AP.canvas('aquarius', 3, 340, 220); ok(pc && pc.width > 0, 'portrait'); } } catch (e) { ok(false, 'portrait ' + e); }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  const errs = errors.filter(e => !/GPU stall|TUNNEL|swiftshader|SwiftShader|WebGL/.test(e) || /Jormungandr GL|GLM shader/.test(e));
  console.log('errors', JSON.stringify(errs.slice(0, 6)));
  const bad = r.fails.length + errs.length; console.log(bad ? 'FAILED ' + bad : 'all ok');
  await browser.close(); process.exit(bad ? 1 : 0);
})();
