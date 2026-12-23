// (FA-sky) the far view's studio: a page with only the mesh builder, the art kit (or its stand-in) and 30d3, the models on a contact sheet.
// usage: node tests/_fa-sky-studio.js <out.png> <model,model,...> [px a unit] [background] [detail]
const { chromium } = require('/opt/npm-tools/node_modules/playwright'), fs = require('fs'), path = require('path');
const SRC = path.resolve(__dirname, '../src/js'), rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
(async () => {
  const [out, names, s, bg, q] = process.argv.slice(2), kit = fs.existsSync(path.join(SRC, '30a2-forest-artkit.js')) && !process.env.STANDIN ? rd('30a2-forest-artkit.js') : '';
  const gm = rd('20k5uz-gl-mesh.js'), a = gm.indexOf('function builder(q) {'), b = gm.indexOf('/* ================= the renderer');
  const b0 = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b0.newPage({ viewport: { width: 1000, height: 700 } });
  p.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').split('\n')[1])); p.on('console', m => console.log('page:', m.text().slice(0, 600)));
  await p.setContent('<!doctype html><body></body>'); await p.addScriptTag({ content: 'var GLM=(()=>{' + gm.slice(a, b) + '\nreturn{builder};})();\n' + kit + '\n' + rd('30d3-forest-farview.js') + '\n' + fs.readFileSync(path.join(__dirname, '_fa-sky-kit.js'), 'utf8') });
  const r = await p.evaluate(({ names, s, bg, q }) => { const L = names.split(',').map(n => { const t = performance.now(), M = AF_FAR.MAKE[n](q), tm = performance.now() - t, P = AF_ART.bake(M.mesh, s); return { n, tris: M.mesh.ntri, ms: Math.round(tm), P }; });
    let x = 0, y = 0, rh = 0, W = 0; const maxW = 1700, at = L.map(o => { if (x + o.P.cv.width > maxW && x) { x = 0; y += rh + 6; rh = 0; } const q = [x, y]; x += o.P.cv.width + 6; rh = Math.max(rh, o.P.cv.height); W = Math.max(W, x); return q; });
    const cv = document.createElement('canvas'); cv.width = W; cv.height = y + rh; const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, W, y + rh); L.forEach((o, i) => c.drawImage(o.P.cv, at[i][0], at[i][1])); return { png: cv.toDataURL('image/png'), info: L.map(o => [o.n, o.tris, o.ms, o.P.cv.width + 'x' + o.P.cv.height].join(' ')), kit: AF_ART.stats }; }, { names, s: +(s || 24), bg: bg || '#7fb3a8', q: +(q || 1) });
  fs.writeFileSync(out, Buffer.from(r.png.split(',')[1], 'base64')); console.log(r.info.join('\n'), JSON.stringify(r.kit)); await b0.close();
})().catch(e => { console.log(String(e).slice(0, 900)); process.exit(1); });
