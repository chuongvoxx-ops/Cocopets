// v481 CE: how long a Sea of Fallen Colours stage takes to load and what the environment painted (diagnostic)
// env: HTML, SI (stage index, 0), DPR (1), OFF=1, SHOT (name: a shot after loading into shots/v481-CE/diag-<name>.png)
const { open } = require('./_ce-lib');
(async () => {
  const T = await open({ dpr: +(process.env.DPR || 1), off: process.env.OFF === '1', fast: true });
  const si = +(process.env.SI || 0), t0 = Date.now();
  await T.dismiss();
  await T.M(i => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; const RS = P.riftState(); RS.prog.colours = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('colours', i); }, si);
  for (let i = 0; i < 200; i++) { const s = await T.M(() => { const P = window.__pp, A = window.COL_PROPS; return { st: P.arc.state, cp: A ? (({ painted, paintMs, tex, texMs, misses }) => ({ painted, paintMs: Math.round(paintMs), tex, texMs: Math.round(texMs), misses }))(A.stats) : null }; });
    console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', JSON.stringify(s)); if (s.st === 'ready') break; await new Promise(r => setTimeout(r, 10000)); }
  await T.M(() => window.__pp.beginPlay()); await T.page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); console.log('play at', ((Date.now() - t0) / 1000).toFixed(0) + 's');
  await T.dismiss(); await T.freeze(); await T.move(4, -3); await T.run(0.6, 8);
  const ms = await T.M(async () => { const o = []; for (let i = 0; i < 6; i++) { const a = performance.now(); await new Promise(r => requestAnimationFrame(r)); o.push(Math.round(performance.now() - a)); } return o; });
  console.log('frame ms (SwiftShader, loaded machine)', JSON.stringify(ms), JSON.stringify(await T.M(() => { const A = window.COL_PROPS, S = window.COL_SKY; return { props: A && (({ passes, overPasses, folded, flecks, lights, land, draws }) => ({ passes, overPasses, folded, flecks, lights, land, draws }))(A.stats), sky: S && S.stats }; })));
  if (process.env.SHOT) await T.shot('v481-CE', 'diag-' + process.env.SHOT);
  console.log('errors', JSON.stringify(T.errors.slice(0, 6)));
  await T.browser.close();
})();
