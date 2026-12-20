// v602: the pet's own gold/crystal breastplate never shows under a worn wraparound outfit, from the very first frame, during a
// walk cycle, on the GPU and on the 2D rig, with four wrapped pets on screen at once (more layers than PetGL's cache of 8 held:
// before v602 the stripped copies' builds were cut short and the plain layers, plate and all, were drawn under the wrap for good).
// Each frame of each pet (drawn from a cold start) must be one of the legitimate pictures: the pet as it is (its plate, no wrap:
// the wrap not shown yet) or the pet without its plate wearing the wrap, drawn later from warm layers with the same pose; a
// picture with the wrap AND the plate matches neither. Reduced motion is emulated so the wrap's own motion is the same in both.
// Usage: node tests/_armour602-plate.js [gl|2d|both]   (TEST_HTML: another build beside test.html, e.g. an older one; PETS: only the first n)
const L = require('./_armour30-lib.js');
const MODE = process.argv[2] || 'both';
const RUN_FN = `(async (o) => {
  const P = window.__pp, st = P.st, pets = [st, ...st.others], AR = self.ARMOUR, A30 = self.ARMOUR30;
  window.__petRate = 1; if (o.gl) { window.__forcePetGL = 1; delete window.__noPetGL; } else { window.__noPetGL = 1; }
  const mk = (sd, rr) => { const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(rr, R); return P.evolveLine(g.form, 7, R)[6]; };
  const forms = [P.formOf(pets.find(p => p.name === 'Fern')), P.formOf(st), mk(1296, 2), mk(4241, 2)], ids = ['armour_blackthorn', 'armour_krakens_grasp', 'armour_seafoam', 'armour_thor'];
  if (o.np) { forms.length = o.np; ids.length = o.np; }
  for (const id of ids) await new Promise(r => A30.ATLAS.onReady(AR.BY_ID[id].fam, r));
  const X = []; for (const f of forms) { const sp = await P.loadSprites(f); sp.rig = await P.loadRig(f); X.push({ f, sp, armor: !!(f.x && f.x.armor) }); }
  const h = 80, W = 230, H = 230, dpr = 2, N = o.N || 36;
  const cvs = X.map(() => { const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; return c; });
  const pose = i => ({ walk: i * 0.55, moving: true, t: i / 30, yaw: 1e-4, wingPh: i / 30 * 9, wingAmp: 14 });
  const drawOne = (c, x, f, sp, D, i) => { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#c9a86a'; g.fillRect(0, 0, c.width, c.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); P.drawPetFull(g, W / 2, H * 0.86, h, { sprites: sp, form: f, t: i / 30, moving: true, walk: i * 0.55, rig: true, circle: false, shadow: false, lights: false, float: false, arm: D, face: 'normal', pose: pose(i) });
    return g.getImageData(0, 0, c.width, c.height).data; };
  // the cold frames (nothing of the stripped copies made yet)
  const test = X.map(() => []);
  for (let i = 0; i < N; i++) { X.forEach((x, k) => { test[k].push(drawOne(cvs[k], x, x.f, x.sp, AR.BY_ID[ids[k]], i)); }); await new Promise(r => requestAnimationFrame(r)); }
  // the legitimate pictures, from warm layers: (A) without the plate, the wrap on; (B) as it is, no wrap; on the GPU also each
  // drawn by the 2D rig (a frame the GPU's layers were not ready for is drawn there)
  const S2 = []; for (const x of X) { const f2 = A30.strip(x.f), sp2 = await P.loadSprites(f2); sp2.rig = await P.loadRig(f2); S2.push({ f2, sp2 }); }
  const refs = async (gl) => { if (gl) delete window.__noPetGL; else window.__noPetGL = 1;
    for (let w = 0; w < 40; w++) { X.forEach((x, k) => { drawOne(cvs[k], x, S2[k].f2, S2[k].sp2, AR.BY_ID[ids[k]], 0); drawOne(cvs[k], x, x.f, x.sp, null, 0); }); await new Promise(r => requestAnimationFrame(r)); }
    return (i, k) => { if (gl) delete window.__noPetGL; else window.__noPetGL = 1; return [drawOne(cvs[k], X[k], S2[k].f2, S2[k].sp2, AR.BY_ID[ids[k]], i), drawOne(cvs[k], X[k], X[k].f, X[k].sp, null, i)]; }; };
  // (compared over the middle of the torso only, from the wrap's socket: the mouth down to the hem, inside the caps (placed from the plain
  // form's plate in play, from the copy's here); wings, halo and lights left out)
  const box = X.map(x => { const A = A30.anchor(x.f, 1), k = h / x.sp.bodyTop * dpr, X0 = W / 2 * dpr, Y0 = H * 0.86 * dpr, c = A.chest;
    return [Math.max(0, Math.floor(X0 - 0.36 * A.W * k)), Math.max(0, Math.floor(Y0 + (c.y - c.h / 2 - 10) * k - 12)), Math.min(W * dpr, Math.ceil(X0 + 0.36 * A.W * k)), Math.min(H * dpr, Math.ceil(Y0 + (c.y + c.h / 2 + 3) * k))]; });
  // (a pixel differs only if no pixel within one of it in the other picture is near its colour: a raster made at a slightly other
  // sharpness moves edges by a fraction of a pixel; the plate's strip is many pixels of another colour)
  let BX = null; const diff = (a, b) => { let n = 0; const [x0, y0, x1, y1] = BX, w = W * dpr, hh = H * dpr; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const j = (y * w + x) * 4; let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1 && !near; dx++) { const yy = y + dy, xx = x + dx; if (yy < 0 || xx < 0 || yy >= hh || xx >= w) continue; const q = (yy * w + xx) * 4; if (Math.abs(a[j] - b[q]) + Math.abs(a[j + 1] - b[q + 1]) + Math.abs(a[j + 2] - b[q + 2]) <= 80) near = true; }
      if (!near) n++; } return n; };
  const R1 = await refs(o.gl), R2 = o.gl ? await refs(false) : null, out = X.map((x, k) => ({ id: ids[k], armor: x.armor, bad: [], wrapFrames: 0, AB: 0 })), tol = 120;
  for (let i = 0; i < N; i++) for (let k = 0; k < X.length; k++) {
    BX = box[k]; const r1 = R1(i, k), r2 = R2 ? R2(i, k) : null, t = test[k][i], dA = Math.min(diff(t, r1[0]), r2 ? diff(t, r2[0]) : 1e9), dB = Math.min(diff(t, r1[1]), r2 ? diff(t, r2[1]) : 1e9);
    if (i === N - 1) out[k].AB = diff(r1[0], r1[1]);
    if (o.dump && i === (o.dumpI != null ? o.dumpI : N - 1)) { const c = document.createElement('canvas'); c.width = W * dpr * 5; c.height = H * dpr; const g = c.getContext('2d'); [t, r1[0], r1[1]].concat(r2 || []).forEach((d, j) => g.putImageData(new ImageData(new Uint8ClampedArray(d), W * dpr, H * dpr), j * W * dpr, 0)); g.strokeStyle = 'red'; g.strokeRect(BX[0], BX[1], BX[2] - BX[0], BX[3] - BX[1]); (window.__dumps = window.__dumps || []).push(c.toDataURL()); }
    if (dA <= tol) out[k].wrapFrames++; else if (dB > tol) out[k].bad.push([i, dA, dB]); }
  return { out, dumps: window.__dumps || [] };
})`;
(async () => {
  const modes = MODE === 'both' ? [true, false] : [MODE === 'gl']; let pass = true;
  for (const gl of modes) {
    const { browser, page, errors } = await L.launch({ html: process.env.TEST_HTML || 'test.html' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const seeds = await page.evaluate(L.PETS_FN); await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
    const rr = await page.evaluate(`${RUN_FN}(${JSON.stringify({ gl, N: 36, np: +process.env.PETS || 0, dump: !!process.env.DUMP, dumpI: process.env.DUMPI != null ? +process.env.DUMPI : null })})`), r = rr.out;
    if (process.env.DUMP) rr.dumps.forEach((u, j) => L.saveData(u, `${process.env.DUMP}-${gl ? 'gl' : '2d'}-${j}.png`));
    for (const x of r) { const ok = x.bad.length === 0 && x.AB > 1000 && x.wrapFrames >= 12; if (!ok) pass = false;
      console.log(`${gl ? 'GPU' : '2D '} ${x.id.padEnd(22)} plate gene:${x.armor} wrap frames:${x.wrapFrames}/36 plate+wrap frames:${x.bad.length}${x.bad.length ? ' first ' + JSON.stringify(x.bad.slice(0, 3)) : ''} ${ok ? 'PASS' : 'FAIL'}`); }
    if (errors.length) { pass = false; console.log('errors', errors.slice(0, 3)); }
    await browser.close();
  }
  console.log(pass ? 'ALL PASS' : 'FAILED'); process.exit(pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
