// v602: no bare body between a wraparound outfit's hem and the tops of the feet, on any pet, for every one of the 70 designs
// (the user: on their green angel pet the legs stepped under a wrap that sat above them, a band of bare belly between).
// The hem is measured on the art itself (the lowest opaque row of the chest picture, from each family's atlas) as the wrap is
// laid at rest: at the middle and across each foot (its centre +- 4 k); it must be at or below the body's bottom (petGeom yb)
// there, and above the soles' line. Also, as before: the middle's top never over the open mouth, never narrower than the body,
// never squashed under 0.66 of its own shape. Forms: the house's pets (the green angel among them) and n varied forms (as
// _armour30-fit600: every star rank, stages 3..7). usage: node tests/_armour602-hem.js [n]   (TEST_HTML: another build, e.g. v601's)
const L = require('./_armour30-lib.js');
const N = +(process.argv[2] || 300);
const FN = `(async (N) => {
  const P = window.__pp, A30 = self.ARMOUR30, AR = self.ARMOUR, rec = A30.poseRec(), buf = A30.buffer();
  for (const k of A30.FAM_ORDER) await new Promise(r => A30.ATLAS.onReady(k, r));
  // each design's chest picture: for each of 200 columns across, the lowest opaque row (as a fraction of its height)
  const PROF = {}, NC = 200;
  for (const D of A30.ALL) { const im = A30.ATLAS.img(D.fam), s = A30.ATLAS.scale(D.fam), u = D.uv.chest, w = Math.round(u[2] * s), h = Math.round(u[3] * s);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(im, u[0] * s, u[1] * s, u[2] * s, u[3] * s, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data, pr = new Float32Array(NC);
    for (let i = 0; i < NC; i++) { const x = Math.min(w - 1, Math.floor((i + 0.5) / NC * w)); let y = h - 1; while (y >= 0 && d[(y * w + x) * 4 + 3] < 128) y--; pr[i] = (y + 1) / h; }
    PROF[D.id] = pr; c.width = c.height = 0; }
  const forms = [];
  const st = P.st; for (const p of [st, ...st.others]) forms.push({ name: p.name, f: P.formOf(p) });
  for (let sd = 1; sd <= N; sd++) { const stars = 1 + (sd % 6), stage = 3 + (Math.floor(sd / 6) % 5), R = P.mulberry32(sd * 7919 + 13), g0 = P.summonGenome(stars, R), line = P.evolveLine(g0.form, stage, R);
    forms.push({ name: '#' + sd, f: P.cleanForm(line[line.length - 1]) || line[line.length - 1] }); }
  const rows = [];
  for (const F of forms) { const f = F.f, g = P.petGeom(f), k = g.k, A = P.arm30Anchor(f, 1), openM = g.my + 12.5 * k + 1.6, big = k > 1.06;
    // (the body's bottom outline at x: the lowest y whose half width reaches |x|)
    const botAt = x => { for (let y = g.yb; y > g.yb - g.h * 0.6; y -= 0.25) if (g.halfW(Math.min(1, Math.max(0, (g.yb - y) / g.h))) >= Math.abs(x)) return y; return g.yb - g.h * 0.6; };
    const hwMax = (y0, y1) => { let m = 0; for (let y = Math.max(y0, g.top); y <= Math.min(y1, g.yb); y += 0.5) m = Math.max(m, g.halfW(Math.min(1, Math.max(0, (g.yb - y) / g.h)))); return m; };
    for (const D of A30.ALL) { const c = A30.layout(D, A30.pose(A, {}, rec), buf)[0], top = c.y - c.h / 2, hem = c.y + c.h / 2, pr = PROF[D.id], ct = hem - c.h * D.fit.centreDepth;
      // the art's hem (pet units) over the span [x0, x1]: its highest point there
      const hemOver = (x0, x1) => { let m = 1e9; for (let i = 0; i < NC; i++) { const x = c.x - c.w / 2 + (i + 0.5) / NC * c.w; if (x >= x0 && x <= x1) m = Math.min(m, top + pr[i] * c.h); } return m; };
      // (over a foot the body shows down to its own outline there or to the foot's top (the feet overlap the body by 3.5 k), whichever is higher)
      const showTo = x => Math.min(botAt(x), g.yb - 3.5 * k);
      const mid = hemOver(-2 * k, 2 * k), fL = hemOver(-g.lx - 4 * k, -g.lx + 4 * k), fR = hemOver(g.lx - 4 * k, g.lx + 4 * k), sL = Math.min(showTo(-g.lx - 4 * k), showTo(-g.lx + 4 * k)), sR = sL;
      rows.push({ pet: F.name, id: D.code, big, k: +k.toFixed(3), mid: +((mid - g.yb) / k).toFixed(2), fL: +((fL - sL) / k).toFixed(2), fR: +((fR - sR) / k).toFixed(2), sole: hem < -0.5, qhem: +((hem - g.yb) / k).toFixed(2),
        cm: (ct - openM) / k, wrc: c.w / (2 * hwMax(ct, hem)), sq: c.h / (c.w * D.fit.heightPerWidth), lx: +(g.lx / k).toFixed(1) }); } }
  return rows; })`;
(async () => {
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what.slice(0, 400)); };
  const { browser, page, errors } = await L.launch({ html: process.env.TEST_HTML || 'test.html' });
  const seeds = await page.evaluate(L.PETS_FN); await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const R = await page.evaluate(`${FN}(${N})`);
  const bad = (fn, what) => { const B = R.filter(fn); check(!B.length, `${what}: ${B.length} of ${R.length}${B.length ? ', e.g. ' + JSON.stringify(B.slice(0, 3)) : ''}`); };
  // the laid hem (the kit's: the bottom of the chest's quad, where it holds every design's hem) on the bottom of the body and over
  // the tops of the feet, on every pet (big-bodied ones too: before v602 theirs rode up to 9.5 k above the body's bottom)
  bad(r => r.qhem < 2.5 || r.qhem > 4.7, 'the laid hem 2.5..4.7 k below the body\'s bottom (over the tops of the feet), every pet');
  // the art's own hem: at the middle within its design's notch (a few designs' hems dip up at the middle: bows, pleats, points; at
  // most 3 k) and over each foot within 2.5 k (scalloped and pointed sides); per design worst printed with BYD=1
  bad(r => r.mid < -3, 'the art\'s hem at the middle no more than 3 k over the body\'s bottom');
  bad(r => r.fL < -2.5 || r.fR < -2.5, 'the art\'s hem over each foot no more than 2.5 k over where the body shows to (the foot\'s top or the outline)');
  const share = R.filter(r => r.fL < 0 || r.fR < 0).length / R.length; check(share < 0.01, 'fits with any bare body over a foot (art measured): ' + (share * 100).toFixed(2) + ' % (under 1 %)');
  bad(r => !r.sole, 'the hem above the soles\' line');
  bad(r => r.cm < -0.05, 'the middle\'s top never over the open mouth');
  bad(r => r.wrc < 0.999, 'never narrower than the body');
  bad(r => r.sq < 0.66, 'never squashed under 0.66');
  const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return +s[Math.floor(p * (s.length - 1))].toFixed(2); };
  const fern = R.filter(r => r.pet === 'Fern'), byD = {}; R.forEach(r => { const b = byD[r.id] = byD[r.id] || { mid: 9, ft: 9 }; b.mid = Math.min(b.mid, r.mid); b.ft = Math.min(b.ft, r.fL, r.fR); });
  if (process.env.BYD) console.log(JSON.stringify(byD));
  console.log(JSON.stringify({ fits: R.length, overFeet: [q(R.map(r => Math.min(r.fL, r.fR)), 0), q(R.map(r => Math.min(r.fL, r.fR)), 0.5)], mid: [q(R.map(r => r.mid), 0), q(R.map(r => r.mid), 0.5)],
    big: R.filter(r => r.big).length, fernOverFeet: [q(fern.map(r => Math.min(r.fL, r.fR)), 0), q(fern.map(r => Math.min(r.fL, r.fR)), 0.5)], fernMouthClear: q(fern.map(r => r.cm), 0) }));
  check(!errors.length, 'page errors: ' + errors.join(' | '));
  console.log(fails.length ? 'FAIL armour602-hem' : 'PASS armour602-hem'); await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
