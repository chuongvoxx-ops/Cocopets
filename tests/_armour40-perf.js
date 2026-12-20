// v601 (Armour II): what a new outfit costs against an original one under identical conditions: the same pet drawn through
// PetGL 300 times bare, in K04 Blackthorn Plate (one of the thirty) and in each of the brief's four new ones (median and p95 ms a
// draw, GPU finish included), quads a draw, textures made and kept (the cap), JS heap before and after, the bytes of each
// family's atlas, and the texture memory (1024 x 1024 RGBA with mip-maps a family, about 5.3 MB) at most kept on the GPU.
// usage: node tests/_armour40-perf.js
const L = require('./_armour30-lib.js');
const fs = require('fs');
(async () => {
  const { browser, page, errors } = await L.launch();
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const R = await page.evaluate(async () => { const P = window.__pp, st = P.st, A = P.acc, AR = self.ARMOUR, W = self.ARMOUR30; window.__forcePetGL = 1;
    const IDS = ['armour_blackthorn', 'armour_luna_moth', 'armour_nine_tails', 'armour_anubis', 'armour_rose_cathedral'];
    st.arms = []; A.accBank(IDS.map(d => Object.assign(A.rollAccessory(30, { t: 'armour', r: 3 }), { d })));
    for (const d of IDS) await new Promise(r => W.ATLAS.onReady(AR.BY_ID[d].fam, r));
    const cv = document.createElement('canvas'); cv.width = 360; cv.height = 360; const c = cv.getContext('2d'), f = P.formOf(st), gl = P.PetGL;
    const run = async n => { const ts = []; for (let i = 0; i < n; i++) { c.setTransform(1, 0, 0, 1, 180, 330); const t0 = performance.now(); gl.draw(c, f, 1.6, { t: i * 0.016, armL: Math.sin(i * 0.2) * 20 }, {}); c.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0); if (i % 30 === 0) await new Promise(r => requestAnimationFrame(r)); } ts.sort((a, b) => a - b); return { med: +ts[n >> 1].toFixed(2), p95: +ts[Math.floor(n * 0.95)].toFixed(2) }; };
    const settle = async () => { for (let i = 0; i < 60; i++) { c.setTransform(1, 0, 0, 1, 180, 330); gl.draw(c, f, 1.6, { t: 0 }, {}); await new Promise(r => requestAnimationFrame(r)); } };
    const heap = () => performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null;
    AR.takeOff(st); await settle(); const h0 = heap(); const out = { bare: await run(300) };
    for (const a of st.arms) { AR.equip(st, a.u); await settle(); const d0 = gl.arm30Stats.draws; const m = await run(300); m.quads = (gl.arm30Stats.draws - d0) / 300; out[AR.BY_ID[a.d].code] = m; }
    // swaps between all five every frame for 300 frames (the late-load and upload path: nothing made per frame once warm)
    const t0 = gl.arm30Stats.tex; for (let i = 0; i < 300; i++) { AR.equip(st, st.arms[i % 5].u); c.setTransform(1, 0, 0, 1, 180, 330); gl.draw(c, f, 1.6, { t: i * 0.016 }, {}); if (i % 30 === 0) await new Promise(r => requestAnimationFrame(r)); }
    out.swapTexMade = gl.arm30Stats.tex - t0; out.heap = [h0, heap()]; out.tex = gl.arm30Stats.tex; out.live = gl.arm30Stats.live; out.texMBkept = +(out.live * 1024 * 1024 * 4 * 4 / 3 / 1048576).toFixed(1);
    return out; });
  const sizes = {}; for (const f of fs.readdirSync(`${L.ROOT}/assets/armour`)) if (/^wrap-/.test(f)) sizes[f] = fs.statSync(`${L.ROOT}/assets/armour/${f}`).size;
  const webp = Object.entries(sizes).filter(([k]) => /webp$/.test(k)), oldF = ['witch', 'barbarian', 'robe', 'plate', 'dragon'];
  const kb = L => Math.round(L.reduce((a, [, v]) => a + v, 0) / 1024);
  console.log(JSON.stringify({ R, webpKB: { first5: kb(webp.filter(([k]) => oldF.some(f => k.includes(f)))), new8: kb(webp.filter(([k]) => !oldF.some(f => k.includes(f)))) }, errors: errors.slice(0, 3) }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
