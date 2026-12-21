// v608 AA: frame strips of a normal attack's pose on six pet shapes (round chibi with arms, winged with arms, armless,
// armless with wings, the white Legendary, the green angel Legendary wearing a wraparound outfit and a headgear), both facings,
// on the GPU (PetGL) and the 2D rig. Writes shots/atkanim-strip-{gl,2d}[-<tag>].png.
// usage: node tests/_atkanim-strip.js [gl|2d|both]   (env: HTML=test.html, TAG, DOT=1 marks the computed paw)
const L = require('./_atkanim-lib.js');
const mode = process.argv[2] || 'both';
(async () => {
  const { browser, page, errors } = await L.launch({ init: 'window.__forcePetGL = 1', html: process.env.HTML || 'test.html' });
  const seeds = await page.evaluate(L.PETS_FN), shapes = await page.evaluate(L.SHAPES_FN);
  console.log('shapes', JSON.stringify(shapes));
  await page.evaluate(`${L.HOUSE2_FN}(${JSON.stringify({ seeds, shapes })})`);
  const times = [-1, 0, 0.033, 0.083, 0.15, 0.3, 0.45, 0.6, 0.8];
  for (const gl of mode === 'both' ? [true, false] : [mode === 'gl']) {
    const base = { times, iv: 0.3, gl, h: 110, aim: [0.92, -0.38], dot: process.env.DOT === '1', frames: 30, wait: 15 };
    const A = await page.evaluate(`${L.STRIP_FN}(${JSON.stringify(Object.assign({ names: ['Chibi', 'Wingy', 'Blob', 'Flit', 'Snow'] }, base))})`);
    const tag = (gl ? 'gl' : '2d') + (process.env.TAG ? '-' + process.env.TAG : '');
    L.save(A.url, `${L.ROOT}/shots/atkanim-strip-${tag}.png`);
    const B = await page.evaluate(`${L.STRIP_FN}(${JSON.stringify(Object.assign({}, base, { names: ['Fern', 'Chibi'], arm: 'armour_amora', hg: 'C01', h: 80, cw: 210, chh: 190 }))})`);
    L.save(B.url, `${L.ROOT}/shots/atkanim-strip-${tag}-worn.png`);
    console.log(tag, 'written', JSON.stringify(A.info.filter(q => q.tt === 0.083 && q.nm === 'Chibi')));
  }
  console.log('errors', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
