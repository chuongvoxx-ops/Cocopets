// Ancient Forest art studio: the kit (30a2) + your module(s) + a sheet, no game. One Chrome, seconds instead of minutes.
//   /home/claude/work/slot-art.sh node tools/forest/art-studio.js <out.png> <sheet.js> [module.js ...]
// A sheet is a plain script; its last statement is `SHEET = { ... }`:
//   SHEET = { W: 1200, H: 800, band: 'lower', res: 70, T: 47, bg: 'ground' | '#hex' | 'grey',
//     cells: [ { label: 'fern', key: 'flora:fern', src: q => ..., o: { h: 1 }, x: 200, y: 300, z: 2.5 },   // z: enlarged this many times (1 = game size)
//              { ref: '/abs/pic.jpg', crop: [x, y, w, h], x, y, z, label } ],                              // a Rift 13 crop beside it
//     draw(c, A, T) { ... } }                                                                            // or anything of your own (live(), shadows, a scene)
//   `res` is the pictures' sharpness (pixels a tile: 70 = a phone at 1.5x), T the size of a tile on the sheet. env: IOS=1 (the shadow map as a phone keeps it), DPR (1), SHOTS='name:json;...' (see draw's third argument `arg`)
// It prints the errors, the compile time (software GL: relative only), the picture memory and the frames baked.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [out, sheet, ...mods] = process.argv.slice(2), root = path.resolve(__dirname, '..', '..'), kit = path.join(root, 'src/js/30a2-forest-artkit.js');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--allow-file-access-from-files'] });
  try {
    const page = await b.newPage({ viewport: { width: 800, height: 600 } }), errs = []; page.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); page.on('console', m => { if (m.type() !== 'log') errs.push(m.text().slice(0, 900)); else console.log(m.text()); });
    await page.addInitScript(() => { window.__AF_GL = 1; }); await page.goto('about:blank'); await page.setContent('<canvas id=cv></canvas>');
    const src = [kit, ...mods.map(m => path.resolve(m)), path.resolve(sheet)].map(f => fs.readFileSync(f, 'utf8')); if (process.env.IOS === '1') src[0] = src[0].replace('gl.DEPTH_COMPONENT24 : gl.DEPTH_COMPONENT16', 'gl.DEPTH_COMPONENT32F : gl.DEPTH_COMPONENT32F'); /* a phone's shadow map: float, what is compared is not clamped */ const refs = {};
    await page.addScriptTag({ content: 'var SHEET;\n' + src.join('\n;\n') + '\n;window.AF_ART = AF_ART; window.SHEET = SHEET;' });
    if (!(await page.evaluate(() => !!SHEET))) { console.log('no sheet: ' + errs.slice(0, 5).join('\n')); return; }
    for (const f of await page.evaluate(() => (SHEET.cells || []).map(c => c.ref).concat(SHEET.refs || []).filter(Boolean))) refs[f] = 'data:image/' + (/png$/.test(f) ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
    const shots = (process.env.SHOTS || '').split(';').filter(Boolean).map(s => { const i = s.indexOf(':'); return i < 0 ? [s, null] : [s.slice(0, i), JSON.parse(s.slice(i + 1))]; }); if (!shots.length) shots.push(['', null]);
    for (const [name, arg] of shots) {
      const r = await page.evaluate(async ({ refs, arg }) => {
        const S = SHEET, A = AF_ART, cv = document.getElementById('cv'), T = S.T || 47; cv.width = S.W; cv.height = S.H; const c = cv.getContext('2d'); A.enter({ res: S.res || 70, light: S.band || 'lower' }); A.ready(null, true);
        const im = {}; for (const k in refs) { im[k] = new Image(); im[k].src = refs[k]; await im[k].decode(); } S.img = im;
        const bg = S.bg || 'ground'; if (bg[0] === '#') { c.fillStyle = bg; c.fillRect(0, 0, S.W, S.H); } else if (bg === 'grey') { c.fillStyle = '#8a8f8c'; c.fillRect(0, 0, S.W, S.H); } else { const P = { shore: ['#D9C693', '#CDB884'], lower: ['#55753C', '#4B6A36'], high: ['#71904A', '#668444'] }[S.band || 'lower']; for (let y = 0; y < S.H; y += T) for (let x = 0; x < S.W; x += T) { c.fillStyle = P[(x / T + y / T) & 1]; c.fillRect(x, y, T, T); } }
        const P = []; for (const q of S.cells || []) if (q.src) { q.pic = A.bake(q.key || 'studio:' + q.label, q.src, Object.assign({ px: q.z ? (S.res || 70) * q.z : undefined }, q.o)); A.finish(q.pic); }
        for (const q of S.cells || []) { const z = q.z || 1; if (q.ref) { const [x, y, w, h] = q.crop || [0, 0, im[q.ref].width, im[q.ref].height]; c.drawImage(im[q.ref], x, y, w, h, q.x, q.y, w * z, h * z); } else if (q.pic) { if (q.pic.sf) A.shadow(c, q.pic, q.x, q.y, T * z, q.f || 0); for (let i = 0; i < (q.all ? q.pic.n : 1); i++) A.draw(c, q.pic, q.x + i * (q.dx || T * 2 * z), q.y, T * z, (q.f || 0) + i); } if (q.label) { c.font = '600 13px sans-serif'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 3; c.strokeText(q.label, q.x, q.y + 26); c.fillText(q.label, q.x, q.y + 26); } }
        if (S.draw) await S.draw(c, A, T, arg); const m = A.mem(); return { ms: Object.assign({}, A.S), mem: m, soft: A.soft, png: cv.toDataURL('image/png').split(',')[1] };
      }, { refs, arg });
      const f = name ? out.replace(/\.png$/, '-' + name + '.png') : out; fs.writeFileSync(f, Buffer.from(r.png, 'base64')); console.log(f, JSON.stringify(r.ms), 'MB', (r.mem.total / 1e6).toFixed(1), JSON.stringify(r.mem.by));
    }
    if (errs.length) console.log('ERRORS', errs.slice(0, 8).join('\n'));
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
