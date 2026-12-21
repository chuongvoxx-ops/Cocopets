// v610 AB: frame strips of a combo: four normals commanded by alternate hands, the 4th the finisher (the two-handed command and
// the charge-up hop), on five pet shapes (round chibi with arms, both facings; winged with arms; armless; armless with wings; the white
// Legendary) and the green angel Legendary wearing a wraparound outfit and a crown (both facings), on the GPU (PetGL) and the 2D rig.
// Writes shots/atkanim2-strip-{gl,2d}.png and shots/atkanim2-strip-{gl,2d}-worn.png.
// usage: node tests/_atkanim2-strip.js [gl|2d|both]   (env: HTML=test.html, RM=1 reduced motion)
const L = require('./_atkanim-lib.js');
const mode = process.argv[2] || 'both';
/* o { names, flips, iv, gl, h, aim, arm, hg, rm }: one row per pet and facing; the columns a timeline over the combo */
const STRIP2_FN = `(async (o) => {
  const P = window.__pp, st = P.st, pets = [st, ...st.others], A = window.ATK_POSE, AR = self.ARMOUR, A30 = self.ARMOUR30;
  window.__forcePetGL = o.gl === false ? 0 : 1; if (o.gl === false) window.__noPetGL = 1; else delete window.__noPetGL;
  const iv = o.iv || 0.32, T0 = 10, shotsAt = [0, 1, 2, 3].map(k => T0 + k * iv), F4 = shotsAt[3];
  const cols = [['rest', T0 - 0.3], ['1 +50ms', T0 + 0.05], ['1 +150', T0 + 0.15], ['2 +50', shotsAt[1] + 0.05], ['2 +150', shotsAt[1] + 0.15], ['3 +50', shotsAt[2] + 0.05], ['3 +150', shotsAt[2] + 0.15],
    ['fin +40 crouch', F4 + 0.04], ['+130 rise', F4 + 0.13], ['+200 up', F4 + 0.2], ['+250', F4 + 0.25], ['+300 thrust', F4 + 0.3], ['+360', F4 + 0.36], ['+450 fall', F4 + 0.45], ['+530 land', F4 + 0.53], ['+900', F4 + 0.9]];
  const names = o.names, h = o.h || 100, cw = o.cw || h * 1.45, chh = o.chh || h * 1.95, flips = o.flips || [false], dpr = 2;
  if (o.hg) await new Promise(r => self.HEADGEAR.ATLAS.onReady(r));
  if (o.arm) { const D = AR.BY_ID[o.arm]; if (D && D.wrap) await new Promise(r => A30.ATLAS.onReady(D.fam, r)); }
  const S = {}; for (const nm of names) { const p = pets.find(q => q.name === nm), f = P.formOf(p); const sp = await P.loadSprites(f); sp.rig = await P.loadRig(f); S[nm] = { sp, f }; }
  const rows = []; names.forEach(nm => (o.flipsBy && o.flipsBy[nm] || flips).forEach(fl => rows.push([nm, fl])));
  const cv = document.createElement('canvas'); cv.width = cw * cols.length * dpr; cv.height = chh * rows.length * dpr; const c = cv.getContext('2d');
  const info = [];
  const draw = (record) => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = o.bg || '#2f4a58'; c.fillRect(0, 0, cv.width, cv.height);
    rows.forEach(([nm, fl], row) => cols.forEach(([lab, tt], ti) => { const X = S[nm], R = A.rec(), fx = fl ? -1 : 1, ax = (o.aim ? o.aim[0] : 1) * fx, ay = o.aim ? o.aim[1] : 0;
      // (the clock the game would give it: from rest, in 1/60 s steps, each shot fired on its time, the 4th told it is the finisher)
      let k = 0; for (let t = T0 - 0.5; t <= tt + 1e-9; t += 1 / 60) { while (k < 4 && shotsAt[k] <= t + 1e-9) { A.fire(R, shotsAt[k], iv, ax, ay, null, X.f, fx); if (k === 3) A.finisher(R, shotsAt[k], { hop: true, jumpH: 1, rm: !!o.rm }); k++; } A.step(R, Math.min(t, tt), fx, 0, 0, false, !!o.rm); }
      A.step(R, tt, fx, 0, 0, false, !!o.rm);
      const face = R.face ? 'attack' : 'normal', tile = h / 1.02, sx = 1 + R.sq * 0.3, sy = 1 - R.sq * 0.3;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      P.drawPetFull(c, (ti + 0.5) * cw, (row + 0.88) * chh, h, { sprites: X.sp, form: X.f, t: 1.2, rig: true, circle: false, shadow: true, lights: false, flip: fl, rot: R.lean, face, z: R.hz * tile, sx, sy,
        arm: o.arm ? AR.BY_ID[o.arm] : undefined, hg: o.hg ? self.HEADGEAR.BY_ID[o.hg] : undefined,
        pose: { walk: 0, moving: false, t: 1.2, cast: 0, wingPh: 0.6, wingAmp: 8 + R.wingAmp, wingFl: R.wingFl, wingAs: R.wingAs, atkW: R.wPose, atkL: R.armL, atkR: R.armR, faceWarm: 'attack' } });
      c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '10px sans-serif'; c.fillText(lab + (ti === 0 ? '  ' + nm + (fl ? ' (L)' : ' (R)') : ''), ti * cw + 4, row * chh + 12);
      if (R.hand && ti > 0 && ti < 7) { c.fillStyle = 'rgba(255,230,120,.9)'; c.fillText(R.hand * fx > 0 ? 'hand: screen R' : 'hand: screen L', ti * cw + 4, row * chh + 24); }
      if (record) info.push({ nm, fl, lab, armL: +R.armL.toFixed(1), armR: +R.armR.toFixed(1), w: +R.wPose.toFixed(2), lean: +R.lean.toFixed(3), hz: +R.hz.toFixed(3), sq: +R.sq.toFixed(3), hand: R.hand, face });
    })); };
  for (let i = 0; i < (o.frames || 30); i++) { draw(false); await new Promise(r => requestAnimationFrame(r)); if (o.wait) await new Promise(r => setTimeout(r, o.wait)); }
  draw(true);
  return { url: cv.toDataURL('image/png'), info };
})`;
(async () => {
  const { browser, page, errors } = await L.launch({ init: 'window.__forcePetGL = 1', html: process.env.HTML || 'test.html' });
  const seeds = await page.evaluate(L.PETS_FN), shapes = await page.evaluate(L.SHAPES_FN);
  console.log('shapes', JSON.stringify(shapes));
  await page.evaluate(`${L.HOUSE2_FN}(${JSON.stringify({ seeds, shapes })})`);
  const rm = process.env.RM === '1';
  for (const gl of mode === 'both' ? [true, false] : [mode === 'gl']) {
    const base = { iv: 0.32, gl, h: 92, aim: [0.94, -0.33], frames: 30, wait: 15, rm };
    const tag = (gl ? 'gl' : '2d') + (rm ? '-rm' : '') + (process.env.TAG ? '-' + process.env.TAG : '');
    const A = await page.evaluate(`${STRIP2_FN}(${JSON.stringify(Object.assign({ names: ['Chibi', 'Wingy', 'Blob', 'Flit', 'Snow'], flipsBy: { Chibi: [false, true] } }, base))})`);
    L.save(A.url, `${L.ROOT}/shots/atkanim2-strip-${tag}.png`);
    const B = await page.evaluate(`${STRIP2_FN}(${JSON.stringify(Object.assign({}, base, { names: ['Fern'], flips: [false, true], arm: 'armour_amora', hg: 'C01', h: 80, cw: 150, chh: 190 }))})`);
    L.save(B.url, `${L.ROOT}/shots/atkanim2-strip-${tag}-worn.png`);
    console.log(tag, 'written', JSON.stringify(A.info.filter(q => q.nm === 'Chibi' && !q.fl).map(q => [q.lab, q.hand, q.armL, q.armR, q.hz, q.sq, q.lean])));
  }
  console.log('errors', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
