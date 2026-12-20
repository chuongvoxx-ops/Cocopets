// v603 HG2 (Headgears II): what a new headgear costs against an original one under identical conditions, and what switching
// pets costs. The same pet drawn through PetGL 300 times bare, in C02 Coco Crown (the original atlas) and in four new pieces
// (four family textures): median and p95 ms a draw (GPU finish included), headgear quads a draw (one), textures made; then a
// team of three wearing pieces of three new families, switched every frame for 300 frames (as a fight's switch does), after the
// team's families were warmed (hg40Preload -> PetGL.warmHg): textures made during the switching (0 expected: shared and reused),
// textures kept (the cap: 6 families), and all eight families cycled to show the cap letting the least recently drawn go; JS heap
// before and after; the bytes of each family texture. SwiftShader timings: relative only.
// usage: node tests/_headgear40-perf.js
const L = require('./_headgear40-lib.js'), fs = require('fs');
(async () => {
  const { browser, page, errors } = await L.launch();
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const R = await page.evaluate(async () => { const P = window.__pp, st = P.st, A = P.acc, H = self.HEADGEAR; window.__forcePetGL = 1;
    const IDS = ['C02', 'hg_oni_kabuto', 'hg_kitsune_crest', 'hg_orrery_hat', 'hg_jackal_headdress'];
    st.accs = []; const mk = id => { const a = A.rollAccessory(30, { t: 'necklace', r: H.BY_ID[id].r }); a.hg = id; st.accs.push(a); return a; }; const items = IDS.map(mk);
    for (const id of IDS) { const D = H.BY_ID[id]; await new Promise(r => D.tex ? H.ATLAS40.onReady(D.tex, r) : H.ATLAS.onReady(r)); }
    const cv = document.createElement('canvas'); cv.width = 360; cv.height = 360; const c = cv.getContext('2d'), gl = P.PetGL, S = gl.hgStats;
    const run = async (f, n) => { const ts = []; for (let i = 0; i < n; i++) { c.setTransform(1, 0, 0, 1, 180, 330); const t0 = performance.now(); gl.draw(c, f, 1.6, { t: i * 0.016 }, {}); c.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0); if (i % 30 === 0) await new Promise(r => requestAnimationFrame(r)); } ts.sort((a, b) => a - b); return { med: +ts[n >> 1].toFixed(2), p95: +ts[Math.floor(n * 0.95)].toFixed(2) }; };
    const settle = async f => { for (let i = 0; i < 60; i++) { c.setTransform(1, 0, 0, 1, 180, 330); gl.draw(c, f, 1.6, { t: 0 }, {}); await new Promise(r => requestAnimationFrame(r)); } };
    const heap = () => performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null;
    const f = P.formOf(st); st.acc.necklace = null; H.preview(null); P.acc && 0; self.HEADGEAR && 0; (window.__pp.acc.renderAccs && 0);
    const touch = () => { st.acc.necklace = st.acc.necklace; }; 
    await settle(f); const h0 = heap(), out = { bare: await run(f, 300) };
    for (const a of items) { st.acc.necklace = a.u; H.preview(f, a.hg); H.preview(null); await settle(f); const d0 = S.draws, t0 = S.tex; const m = await run(f, 300); m.quads = (S.draws - d0) / 300; m.texMadeWhileDrawing = S.tex - t0; out[a.hg] = m; }
    // a team of three, new families, switched every frame (a fight's switch): warmed first
    const team = [st, st.others.find(p => p.name === 'Fern'), st.others.find(p => p.name === 'Viola')]; st.party = team.slice(1).map(p => p.uid);
    // (three families not drawn yet: their textures must be made by the warm-up, not by the switching)
    const t3 = ['hg_luna_moth_tiara', 'hg_kraken_crown', 'hg_glacier_crown']; team.forEach((p, i) => { p.acc.necklace = mk(t3[i]).u; }); st.others.forEach(p => { if (!team.includes(p)) p.acc.necklace = null; });
    const w0 = S.warm, x0 = S.tex40, tl = []; H.preload(); for (let i = 0; i < 40 && S.tex40 - x0 < 3; i++) { await new Promise(r => setTimeout(r, 100)); if (i % 10 === 0) tl.push([i, S.warm - w0, S.tex40, H.ATLAS40.loaded().join('+')]); } const warm = S.warm - w0, ahead = S.tex40 - x0; out.tl = tl;
    const forms = team.map(p => P.formOf(p)), tex0 = S.tex; for (const fm of forms) await settle(fm);
    const ts = []; for (let i = 0; i < 300; i++) { const fm = forms[i % 3]; c.setTransform(1, 0, 0, 1, 180, 330); const q0 = performance.now(); gl.draw(c, fm, 1.6, { t: i * 0.016 }, {}); c.getImageData(0, 0, 1, 1); ts.push(performance.now() - q0); if (i % 30 === 0) await new Promise(r => requestAnimationFrame(r)); }
    ts.sort((a, b) => a - b); out.switch = { med: +ts[150].toFixed(2), p95: +ts[285].toFixed(2), texMade: S.tex - tex0, warm, ahead, live: S.live40 };
    // every family in turn (more than the cap): the least recently drawn let go, at most 6 kept
    const fam8 = H.FAM40_ORDER.map(k => H.ITEMS40.find(D => D.tex === k).id); for (const id of fam8) { const D = H.BY_ID[id]; await new Promise(r => H.ATLAS40.onReady(D.tex, r)); }
    const fr0 = S.freed; for (let round = 0; round < 2; round++) for (const id of fam8) { H.preview(f, id); for (let i = 0; i < 12; i++) { c.setTransform(1, 0, 0, 1, 180, 330); gl.draw(c, f, 1.6, { t: i * 0.016 }, {}); } await new Promise(r => requestAnimationFrame(r)); }
    H.preview(null); out.cycle = { freed: S.freed - fr0, live: S.live40, tex40: S.tex40 };
    out.heap = [h0, heap()]; out.stats = JSON.parse(JSON.stringify(S));
    return out; });
  const sizes = {}; for (const f of fs.readdirSync(`${L.ROOT}/assets/headgear`)) sizes[f] = fs.statSync(`${L.ROOT}/assets/headgear/${f}`).size;
  console.log(JSON.stringify(R, null, 0));
  console.log('texture bytes (KB):', Object.entries(sizes).map(([k, v]) => k + ' ' + Math.round(v / 1024)).join(', '));
  const news = ['hg_oni_kabuto', 'hg_kitsune_crest', 'hg_orrery_hat', 'hg_jackal_headdress'];
  check(news.every(id => R[id].quads < 1.05) && R.C02.quads < 1.05, 'one quad a headgear, new or old (a few extra: the page\'s own pet drawn meanwhile)', news.map(id => R[id].quads));
  check(news.every(id => R[id].texMadeWhileDrawing === 0), 'no texture made while drawing (made once, kept)');
  check(news.every(id => R[id].med <= R.C02.med * 1.25 + 0.3), 'a new piece costs about what an original one does (median ms a draw)', [R.C02.med, news.map(id => R[id].med)]);
  check(R.switch.texMade === 0 && R.switch.ahead === 3 && R.switch.warm >= 1, 'a team of three new families: their 3 textures on the GPU before any switch (the warm-up, or the page drawing that pet), then switching every frame makes none (shared, reused)', R.switch);
  check(R.cycle.live <= 6 && R.cycle.freed >= 2, 'all eight families in turn: at most 6 family textures kept (the least recently drawn let go)', R.cycle);
  check(!errors.length, 'no page errors', errors.slice(0, 3));
  await browser.close();
  console.log(fails.length ? `FAIL headgear40-perf (${fails.length})` : 'PASS headgear40-perf');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
