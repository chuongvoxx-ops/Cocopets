// v600: the wraparound armour's fit, measured. usage: node tests/_armour30-fit600.js [n]
//  1. the sweep: n (default 600) varied pet forms (every star rank, stages 3..7, Legendaries, pets with their own breastplate, with
//     and without arms) wearing four outfits of different shapes (Dawn, Willow, Lionheart, Blackthorn): the wrap's laid quad
//     against the bare body (petGeom): its middle's top never over the open mouth; at least as wide as the body across its middle;
//     its hem over the bottom of the body and a little of the feet (a big-bodied pet's may ride higher, never into the mouth);
//     never squashed below 0.66 of its own shape.
//  2. the drawing: 12 of them (a Celestial Legendary with a great wing fan among them) drawn on the GPU and on the 2D rig, with
//     and without the chest wrap: the wrap's drawn pixels sit where the quad says (hem and width within 3 units) on both, and the
//     bare pet's feet stand on the same line on both (the GPU's pictures of a big frame were letterboxed: squashed and lifted)
const L = require('./_armour30-lib.js');
const N = +(process.argv[2] || 600);
const SWEEP = `((N) => {
  const P = window.__pp, A30 = self.ARMOUR30, AR = self.ARMOUR, out = [], rec = A30.poseRec(), buf = A30.buffer();
  const DES = ['armour_dawn', 'armour_willow', 'armour_lionheart', 'armour_blackthorn'];
  for (let sd = 1; sd <= N; sd++) { const stars = 1 + (sd % 6), stage = 3 + (Math.floor(sd / 6) % 5);
    const R = P.mulberry32(sd * 7919 + 13), g0 = P.summonGenome(stars, R), line = P.evolveLine(g0.form, stage, R), f = P.cleanForm(line[line.length - 1]) || line[line.length - 1];
    const g = P.petGeom(f), k = g.k, A = P.arm30Anchor(f, 1), openM = g.my + 12.5 * k + 1.6;
    const hwMax = (y0, y1) => { let m = 0; for (let y = Math.max(y0, g.top); y <= Math.min(y1, g.yb); y += 0.5) m = Math.max(m, g.halfW(Math.min(1, Math.max(0, (g.yb - y) / g.h)))); return m; };
    for (const id of DES) { const D = AR.BY_ID[id], c = A30.layout(D, A30.pose(A, {}, rec), buf)[0], hem = c.y + c.h / 2, ct = hem - c.h * D.fit.centreDepth;
      out.push({ sd, id, k, big: k > 1.06, cm: (ct - openM) / k, wrc: c.w / (2 * hwMax(ct, hem)), hem: (hem - g.yb) / k, sq: c.h / (c.w * D.fit.heightPerWidth), feet: hem < -0.5 }); } }
  return out; })`;
const DRAW = `(async (o) => {
  const P = window.__pp, A30 = self.ARMOUR30, AR = self.ARMOUR, D = AR.BY_ID[o.id]; await new Promise(r => A30.ATLAS.onReady(D.fam, r));
  const R = P.mulberry32(o.sd * 7919 + 13), g0 = P.summonGenome(o.stars, R), line = P.evolveLine(g0.form, o.stage, R), f = P.cleanForm(line[line.length - 1]) || line[line.length - 1];
  window.__forcePetGL = o.gl ? 1 : 0; if (o.gl) delete window.__noPetGL; else window.__noPetGL = 1;
  const S = await P.loadSprites(f); S.rig = await P.loadRig(f); const h = 150, W = 520, Hc = 420, X = W / 2, Y = 360, kp = h / S.bodyTop;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hc; const c = cv.getContext('2d', { willReadFrequently: true });
  const shot = async (arm, hideC) => { A30.hide('chest', !!hideC); let px = null;
    for (let i = 0; i < 16; i++) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, Hc);
      P.drawPetFull(c, X, Y, h, { sprites: S, form: f, t: 0.5, rig: true, circle: false, shadow: false, lights: false, float: false, breathe: false, arm, hg: null });
      await new Promise(r => requestAnimationFrame(r)); await new Promise(r => setTimeout(r, 25)); }
    px = c.getImageData(0, 0, W, Hc).data; A30.hide('chest', false); return px; };
  const bare = await shot(null), on = await shot(D), off = await shot(D, true);
  let fb = -1; for (let y = Hc - 1; y >= 0 && fb < 0; y--) for (let x = 0; x < W; x++) if (bare[(y * W + x) * 4 + 3] > 60) { fb = y; break; }
  let x0 = W, x1 = -1, y0 = Hc, y1 = -1; for (let y = 0; y < Hc; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (Math.abs(on[i] - off[i]) + Math.abs(on[i + 1] - off[i + 1]) + Math.abs(on[i + 2] - off[i + 2]) + Math.abs(on[i + 3] - off[i + 3]) > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  const A = P.arm30Anchor(f, 1), q = A30.layout(D, A30.pose(A, {}, A30.poseRec()), A30.buffer())[0];
  return { gl: !!o.gl, feet: (fb + 1 - Y) / kp, hem: (y1 + 1 - Y) / kp, w: (x1 - x0 + 1) / kp, qhem: q.y + q.h / 2, qw: q.w, drew: x1 >= 0 }; })`;
(async () => {
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); };
  let { browser, page, errors } = await L.launch();
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true; });
  const R = await page.evaluate(`${SWEEP}(${N})`);
  const bad = (f, what) => { const B = R.filter(f); check(!B.length, `${what}: ${B.length} of ${R.length}, e.g. ${JSON.stringify(B.slice(0, 3))}`); return B.length; };
  bad(r => r.cm < -0.05, 'the middle over the open mouth');
  bad(r => r.wrc < 0.999, 'narrower than the body across its middle');
  bad(r => r.sq < 0.66, 'squashed under 0.66 of its own shape');
  bad(r => !r.big && (r.hem < 2.5 || r.hem > 4.7), 'hem off the bottom of the body and the tops of the feet (not big-bodied)');
  bad(r => r.big && (r.hem < -9.5 || r.hem > 4.7), 'a big-bodied pet\'s hem off its range');
  bad(r => !r.feet, 'hem above the floor line');
  const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return +s[Math.floor(p * (s.length - 1))].toFixed(2); };
  console.log(JSON.stringify({ n: R.length, wrc: [q(R.map(r => r.wrc), 0), q(R.map(r => r.wrc), 0.5)], sq: [q(R.map(r => r.sq), 0), q(R.map(r => r.sq), 0.05)], hem: [q(R.map(r => r.hem), 0), q(R.map(r => r.hem), 0.5), q(R.map(r => r.hem), 1)] }));
  // the drawing, GPU and 2D (a browser at a time, restarted every few pets: a Legendary's layers are large)
  const PETS = [{ sd: 7399, stars: 6, stage: 7 }, { sd: 184, stars: 5, stage: 3 }, { sd: 600, stars: 1, stage: 3 }, { sd: 145, stars: 2, stage: 7 }, { sd: 30, stars: 1, stage: 3 }, { sd: 412, stars: 5, stage: 6 },
    { sd: 12, stars: 1, stage: 5 }, { sd: 77, stars: 6, stage: 7 }, { sd: 250, stars: 3, stage: 4 }, { sd: 333, stars: 4, stage: 6 }, { sd: 451, stars: 2, stage: 3 }, { sd: 520, stars: 5, stage: 7 }];
  const IDS = ['armour_dawn', 'armour_lionheart', 'armour_willow'];
  for (const [i, p] of PETS.entries()) {
    if (i && i % 4 === 0) { await browser.close(); ({ browser, page, errors } = await L.launch()); await page.evaluate(() => { window.__pp.quickStart('Bot'); }); }
    const id = IDS[i % IDS.length], G = await page.evaluate(`${DRAW}(${JSON.stringify(Object.assign({ id, gl: true }, p))})`), T = await page.evaluate(`${DRAW}(${JSON.stringify(Object.assign({ id, gl: false }, p))})`);
    for (const M of [G, T]) { check(M.drew && Math.abs(M.hem - M.qhem) < 3 && Math.abs(M.w - M.qw) < 3 + M.qw * 0.04, `#${p.sd} ${id} ${M.gl ? 'GPU' : '2D'}: the wrap drawn where it is laid: ${JSON.stringify(M)}`); }
    check(Math.abs(G.feet - T.feet) < 2.5, `#${p.sd}: the bare pet stands on the same line on the GPU and the 2D rig: GPU ${G.feet.toFixed(1)} 2D ${T.feet.toFixed(1)}`);
    console.log(`#${p.sd} ${id} GPU hem ${G.hem.toFixed(1)}/${G.qhem.toFixed(1)} w ${G.w.toFixed(1)}/${G.qw.toFixed(1)} feet ${G.feet.toFixed(1)} | 2D hem ${T.hem.toFixed(1)} w ${T.w.toFixed(1)} feet ${T.feet.toFixed(1)}`);
  }
  check(!errors.length, 'page errors: ' + errors.join(' | '));
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS armour30-fit600');
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
