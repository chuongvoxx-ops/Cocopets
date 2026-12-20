// v596 AW: what a wrap costs: the same pet drawn through PetGL 300 times with and without an outfit (median and p95 ms a
// draw, GPU finish included), the quads drawn, textures made (one a family), and the stripped entry built once.
// usage: node tests/_armour30-perf.js
const L = require('./_armour30-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch();
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const R = await page.evaluate(async () => { const P = window.__pp, st = P.st, A = P.acc, AR = self.ARMOUR, W = self.ARMOUR30; window.__forcePetGL = 1;
    st.arms = []; A.accBank([Object.assign(A.rollAccessory(30, { t: 'armour', r: 3 }), { d: 'armour_blackthorn' })]); await new Promise(r => W.ATLAS.onReady('plate', r));
    const cv = document.createElement('canvas'); cv.width = 360; cv.height = 360; const c = cv.getContext('2d'), f = P.formOf(st), gl = P.PetGL;
    const run = async n => { const ts = []; for (let i = 0; i < n; i++) { c.setTransform(1, 0, 0, 1, 180, 330); const t0 = performance.now(); gl.draw(c, f, 1.6, { t: i * 0.016, armL: Math.sin(i * 0.2) * 20 }, {}); c.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0); if (i % 30 === 0) await new Promise(r => requestAnimationFrame(r)); } ts.sort((a, b) => a - b); return { med: +ts[n >> 1].toFixed(2), p95: +ts[Math.floor(n * 0.95)].toFixed(2) }; };
    AR.takeOff(st); for (let i = 0; i < 40; i++) { c.setTransform(1, 0, 0, 1, 180, 330); gl.draw(c, f, 1.6, { t: 0 }, {}); await new Promise(r => requestAnimationFrame(r)); }
    const off = await run(300);
    AR.equip(st, st.arms[0].u); for (let i = 0; i < 60; i++) { c.setTransform(1, 0, 0, 1, 180, 330); gl.draw(c, f, 1.6, { t: 0 }, {}); await new Promise(r => requestAnimationFrame(r)); }
    const d0 = gl.arm30Stats.draws, on = await run(300), d1 = gl.arm30Stats.draws;
    const mem = W.ATLAS.loaded().length * 1024 * 1024 * 4 * 4 / 3;
    return { off, on, quadsPerDraw: (d1 - d0) / 300, tex: gl.arm30Stats.tex, texMB: +(mem / 1048576).toFixed(1), cache: gl.cache.size }; });
  console.log(JSON.stringify({ R, errors: errors.slice(0, 3) }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
