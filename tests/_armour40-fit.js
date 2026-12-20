// v601 (Armour II): the v600 fit sweep across the forty new outfits. usage: node tests/_armour40-fit.js [n]
//  n (default 600) varied pet forms (as tests/_armour30-fit600.js: every star rank, stages 3..7, Legendaries, pets with their
//  own breastplate, with and without arms) wearing every one of the forty (24 000 fits): the wrap's laid quad against the bare
//  body (petGeom), by the same rules as the thirty: its middle's top never over the open mouth; at least as wide as the body
//  across its middle; its hem over the bottom of the body and a little of the feet (a big-bodied pet's may ride higher, never
//  into the mouth); never squashed below 0.66 of its own shape; the hem above the soles' line. Also: the hem one place a pet
//  whatever is worn (all 70), and how much the first thirty moved with the forty in the lift's bound (the anchor's own
//  lift with only the thirty's room against all seventy's).
const L = require('./_armour30-lib.js');
const N = +(process.argv[2] || 600);
const SWEEP = `((N) => {
  const P = window.__pp, A30 = self.ARMOUR30, AR = self.ARMOUR, out = [], rec = A30.poseRec(), buf = A30.buffer(), hems = [];
  const DES = A30.ITEMS40.map(D => D.id), ALL = A30.ALL.map(D => D.id);
  for (let sd = 1; sd <= N; sd++) { const stars = 1 + (sd % 6), stage = 3 + (Math.floor(sd / 6) % 5);
    const R = P.mulberry32(sd * 7919 + 13), g0 = P.summonGenome(stars, R), line = P.evolveLine(g0.form, stage, R), f = P.cleanForm(line[line.length - 1]) || line[line.length - 1];
    const g = P.petGeom(f), k = g.k, A = P.arm30Anchor(f, 1), openM = g.my + 12.5 * k + 1.6;
    const hwMax = (y0, y1) => { let m = 0; for (let y = Math.max(y0, g.top); y <= Math.min(y1, g.yb); y += 0.5) m = Math.max(m, g.halfW(Math.min(1, Math.max(0, (g.yb - y) / g.h)))); return m; };
    let h0 = null, h1 = null; for (const id of ALL) { const D = AR.BY_ID[id], c = A30.layout(D, A30.pose(A, {}, rec), buf)[0], hem = c.y + c.h / 2; h0 = h0 === null ? hem : Math.min(h0, hem); h1 = h1 === null ? hem : Math.max(h1, hem); }
    hems.push(h1 - h0);
    for (const id of DES) { const D = AR.BY_ID[id], c = A30.layout(D, A30.pose(A, {}, rec), buf)[0], hem = c.y + c.h / 2, ct = hem - c.h * D.fit.centreDepth;
      out.push({ sd, id: D.code, k, big: k > 1.06, cm: (ct - openM) / k, wrc: c.w / (2 * hwMax(ct, hem)), hem: (hem - g.yb) / k, sq: c.h / (c.w * D.fit.heightPerWidth), feet: hem < -0.5 }); }
    out.up = (out.up || 0) + (A.up > 0 ? 1 : 0); }
  return { rows: out, hemSpread: Math.max(...hems), up: out.up }; })`;
(async () => {
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); };
  const { browser, page, errors } = await L.launch();
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true; });
  const S = await page.evaluate(`${SWEEP}(${N})`), R = S.rows;
  const per = {}; const bad = (f, what) => { const B = R.filter(f); B.forEach(r => { per[r.id] = per[r.id] || {}; per[r.id][what] = (per[r.id][what] || 0) + 1; }); check(!B.length, `${what}: ${B.length} of ${R.length}, e.g. ${JSON.stringify(B.slice(0, 3))}`); return B.length; };
  bad(r => r.cm < -0.05, 'middle over the open mouth');
  bad(r => r.wrc < 0.999, 'narrower than the body');
  bad(r => r.sq < 0.66, 'squashed under 0.66');
  bad(r => !r.big && (r.hem < 2.5 || r.hem > 4.7), 'hem off its range (not big-bodied)');
  bad(r => r.big && (r.hem < -9.5 || r.hem > 4.7), 'hem off its range (big-bodied)');
  bad(r => !r.feet, 'hem above the floor line');
  check(S.hemSpread < 1e-6, 'one hem a pet whatever is worn (all 70): spread ' + S.hemSpread);
  const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return +s[Math.floor(p * (s.length - 1))].toFixed(2); };
  console.log(JSON.stringify({ n: R.length, pets: N, lifted: S.up, wrc: [q(R.map(r => r.wrc), 0), q(R.map(r => r.wrc), 0.5)], sq: [q(R.map(r => r.sq), 0), q(R.map(r => r.sq), 0.05)], cm: [q(R.map(r => r.cm), 0), q(R.map(r => r.cm), 0.5)], hem: [q(R.map(r => r.hem), 0), q(R.map(r => r.hem), 0.5), q(R.map(r => r.hem), 1)] }));
  if (Object.keys(per).length) console.log('by outfit: ' + JSON.stringify(per));
  // the brief's four on its three pets (white dragon, green angel, violet cub): each centre motif's top (fox mask, jackal ears,
  // rose window, the moth's jewel) under the open mouth, by how much (body units / k); the pet's own gold plate left out under it
  const seeds = await page.evaluate(L.PETS_FN); await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const F = await page.evaluate(() => { const P = window.__pp, st = P.st, A30 = self.ARMOUR30, AR = self.ARMOUR, out = [];
    for (const p of [st, ...st.others].slice(0, 3)) { const f = P.formOf(p), g = P.petGeom(f), k = g.k, A = P.arm30Anchor(f, 1), openM = g.my + 12.5 * k + 1.6;
      for (const id of ['armour_luna_moth', 'armour_nine_tails', 'armour_anubis', 'armour_rose_cathedral']) { const D = AR.BY_ID[id], q = A30.layout(D, A30.pose(A, {}, A30.poseRec()), A30.buffer()), c = q[0], hem = c.y + c.h / 2, ct = hem - c.h * D.fit.centreDepth;
        out.push({ pet: p.name, id: D.code, clear: +((ct - openM) / k).toFixed(2), sq: +(c.h / (c.w * D.fit.heightPerWidth)).toFixed(2), plateOff: !(f.x && f.x.armor) || A30.strip(f).x.armor === false }); } }
    return out; });
  console.log('the brief\'s four: ' + F.map(r => `${r.pet}/${r.id} clear ${r.clear} sq ${r.sq}`).join(', '));
  check(F.length === 12 && F.every(r => r.clear >= -0.05 && r.plateOff), 'the four on the white, green and violet pets: each centre motif under the open mouth; the gold plate left out under it: ' + JSON.stringify(F.filter(r => !(r.clear >= -0.05 && r.plateOff))));
  check(!errors.length, 'page errors: ' + errors.join(' | '));
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS armour40-fit');
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
