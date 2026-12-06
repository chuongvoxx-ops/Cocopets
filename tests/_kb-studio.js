// (v482 KB) The Choir Before Creation's bosses in the studio: each of the fight's art poses (and a few of KB's own) painted by the fight's
// own draw, once as the 2D drawing (window.__AUR_GL = 0) and once as the GPU model (window.__AUR_GL = 1 on a software rasteriser), side by
// side at the same tile size over the arena's floor colour (_kb-studio-lib.js).   -> OUT/studio-<boss>-<n>-<d2|gl>.png, OUT/studio-<boss>-sheet-*.png
// usage: HTML=... node tests/_kb-studio.js [tammor veyra heart]   env: DPR (1), MODE ('both' | '2d' | 'gl'), T (tile px, 24), OUT, LOD (0 | 1), LOW=1, POSES=0,2
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
const { studio } = require('./_kb-studio-lib');
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const p = await b.newPage({ viewport: { width: 600, height: 520 } }); p.setDefaultTimeout(3600000); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (/Tammor|Veyra|Heart|GLM|CHO3|shader|Shader/.test(m.text())) errs.push('console: ' + m.text().slice(0, 600)); });
  await p.goto('file://' + path.resolve(process.env.HTML)); await p.waitForFunction(() => window.__pp, null, { timeout: 300000 });
  await p.evaluate(() => { window.__pp.quickStart('Bot'); });
  if (process.env.LOW === '1') await p.evaluate(() => { window.__pp.st.lowFx = true; });
  if (process.env.LOD) await p.evaluate(l => { window.__MB_LOD = +l; }, process.env.LOD);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['tammor'];
  await studio(p, ids, { out: process.env.OUT ? path.resolve(process.env.OUT) : path.resolve(__dirname, '../shots/v482-KB'), mode: process.env.MODE, dpr: +(process.env.DPR || 1), T: +(process.env.T || 24), poses: process.env.POSES ? process.env.POSES.split(',').map(Number) : null, tag: (process.env.LOW === '1' ? '-low' : '') + (process.env.LOD ? '-lod' + process.env.LOD : '') });
  console.log('errors', errs.length, errs.slice(0, 6)); await b.close();
})();
