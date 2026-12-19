// v593 HG: the fit on the head, as contact sheets drawn by the game's own pet drawing (drawPetSprite -> drawPetRig: PetGL
// on the GPU, or the Canvas2D fallback): all 32 designs on a round plain pet and on the green winged one; the brief's
// four visual targets and one piece a family on the white, green, pink and purple winged pets and the plain one; the
// same with the pet turned and squashed (a jump's pose). Also checks the geometry rules: the lowest central point at
// least 4 % of the bare head width over the eyes, and each family's span within the brief's range.
// usage: node tests/_headgear-fit.js [gpu|2d]   (shots/headgear-fit-*.png)
const L = require('./_headgear-lib.js');
const mode = process.argv[2] || 'gpu';
(async () => {
  const { browser, page, errors } = await L.launch({ dpr: 1, init: mode === 'gpu' ? 'window.__forcePetGL = 1' : 'window.__noPetGL = 1' });
  const seeds = await page.evaluate(L.PET_SEEDS_FN);
  console.log('seeds', JSON.stringify(seeds));
  await page.evaluate(`${L.SETUP_FN}(${JSON.stringify(seeds)})`);
  const sheet = async (name, petIdx, ids, opt) => {
    const url = await page.evaluate(async ([petIdx, ids, opt]) => {
      const P = window.__pp, st = P.st, all = [st, ...st.others], H = self.HEADGEAR;
      const pets = petIdx.map(i => all[i]), Ss = [];
      for (const p of pets) { const f = P.formOf(p), S = await P.loadSprites(f); S.rig = await P.loadRig(S.form); Ss.push(S); }
      const cell = opt.cell || 180, cols = ids.length, cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = pets.length * cell * 1.1 + 24; const c = cv.getContext('2d');
      c.fillStyle = opt.bg || '#2a3446'; c.fillRect(0, 0, cv.width, cv.height);
      for (let pass = 0; pass < (opt.passes || 30); pass++) {   // (the GPU's layers are made over a few frames)
        c.fillStyle = opt.bg || '#2a3446'; c.fillRect(0, 0, cv.width, cv.height);
        Ss.forEach((S, r) => ids.forEach((id, j) => { const D = id ? H.BY_ID[id] : null; c.save(); const x = j * cell + cell / 2, y = r * cell * 1.1 + cell * 0.98;
          try { P.drawPetSprite(c, x, y, cell * 0.36, { sprites: S, rig: true, hg: D, pose: Object.assign({ t: 1.2, walk: 0, moving: false }, opt.pose || {}), face: 'normal', sx: opt.sx || 1, sy: opt.sy || 1 }); } catch (e) { c.fillStyle = 'red'; c.fillText(String(e).slice(0, 40), x - 60, y); }
          c.restore(); if (r === 0) { c.fillStyle = '#fff'; c.font = '13px sans-serif'; c.fillText(id || 'none', j * cell + 6, cv.height - 8); } }));
        await new Promise(r => requestAnimationFrame(r));
      }
      return cv.toDataURL('image/png');
    }, [petIdx, ids, opt || {}]);
    require('fs').writeFileSync(`${L.ROOT}/shots/headgear-fit-${mode}-${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
  };
  require('fs').mkdirSync(`${L.ROOT}/shots`, { recursive: true });
  const ALL = await page.evaluate(() => self.HEADGEAR.ITEMS.map(D => D.id));
  for (let i = 0; i < 4; i++) await sheet('all32-' + 'TCWV'[i], [4, 1], ALL.slice(i * 8, i * 8 + 8), { cell: 170 });
  await sheet('targets', [0, 1, 2, 3, 4], [null, 'C02', 'T06', 'W05', 'V02', 'V07', 'C08', 'W08'], { cell: 170 });
  await sheet('big', [1, 2, 0], ['C02', 'T06', 'W05', 'V02', 'V07'], { cell: 300 });
  await sheet('turned', [1, 2, 4], ['C02', 'T06', 'W05', 'V07'], { cell: 170, pose: { yaw: 0.5 } });
  await sheet('squash', [1, 4], ['C02', 'W05', 'V08'], { cell: 170, sx: 1.12, sy: 0.86 });
  // the geometry rules, measured
  const G = await page.evaluate(() => { const P = window.__pp, st = P.st, all = [st, ...st.others], H = self.HEADGEAR, rows = [];
    all.forEach(p => { const f = P.formOf(p), A = H.anchor(f, 1); H.ITEMS.forEach(D => { const Q = H.place(D, A, {}); rows.push({ pet: p.name, id: D.id, eyeGap: (A.eye - Q.ay) / A.B, span: Q.w / A.B }); }); });
    return rows; });
  const ranges = { T: [0.65, 0.77], C: [0.69, 0.83], W: [1.07, 1.13], V: [0.95, 1.16] };
  const badEye = G.filter(r => r.eyeGap < 0.04 - 1e-9), badSpan = G.filter(r => r.span < ranges[r.id[0]][0] - 1e-9 || r.span > ranges[r.id[0]][1] + 1e-9);
  console.log((badEye.length ? 'FAIL ' : 'ok   ') + 'every design\'s lowest central point at least 4 % of the head width over the eyes, on every pet', badEye.slice(0, 4));
  console.log((badSpan.length ? 'FAIL ' : 'ok   ') + 'every span within its family\'s range', badSpan.slice(0, 4));
  console.log('errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
  process.exit(badEye.length || badSpan.length || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
