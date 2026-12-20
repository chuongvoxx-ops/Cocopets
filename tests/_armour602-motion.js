// v602: the wraparound outfits' motion (03b2b arm30Motion / arm30PoseMove / arm30Pose), checked on its own records with
// synthetic inputs: each design's material kind; the hem follows each stepping leg (and sits over that leg); a landing dips
// cloth and gives fur, never metal; cloth trails on a turn; the caps lag their arms and settle; on a turn the wrap keeps the
// body's full width (its ends at the body's edges) and its picture slides inside; reduced motion (no sway, trail, bounce or
// light; the hem still follows the legs) and Fewer effects (no light, half the trail); the kit's layout untouched (yaw 0 as before).
// Usage: node tests/_armour602-motion.js
const L = require('./_armour30-lib.js');
const FN = `(async () => {
  const P = window.__pp, st = P.st, A30 = self.ARMOUR30, AR = self.ARMOUR, out = { ok: {}, info: {} }, ok = (k, v) => { out.ok[k] = !!v; };
  const pets = [st, ...st.others], f = P.formOf(pets.find(p => p.name === 'Fern')), A = A30.anchor(f, 1);
  // 1. the kinds
  const cnt = {}; A30.ALL.forEach(D => { const m = A30.matOf(D); cnt[m] = (cnt[m] || 0) + 1; }); out.info.kinds = cnt;
  ok('kinds', Object.keys(cnt).sort().join() === 'cloth,crystal,fur,metal' && A30.ALL.length === 70);
  ok('kindPicks', A30.matOf(AR.BY_ID.armour_hazel) === 'cloth' && A30.matOf(AR.BY_ID.armour_wolf) === 'fur' && A30.matOf(AR.BY_ID.armour_blackthorn) === 'metal' && A30.matOf(AR.BY_ID.armour_crystal_wyrm) === 'crystal' && A30.matOf(AR.BY_ID.armour_glacier_keep) === 'crystal' && A30.matOf(AR.BY_ID.armour_ace_pilot) === 'fur');
  // a run of frames through the motion (key: a fresh object a run), returning the records seen
  const run = (D, frames, rm) => { const key = {}, wr = A30.wrapRec(), seen = []; for (const q of frames) { const Q = Object.assign({ yaw: 0, aL: 0, aR: 0 }, q); A30.motion(key, D, Q, A, wr); seen.push(Object.assign({ aL: Q.aL }, wr)); } return seen; };
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i / 60));
  const cloth = AR.BY_ID.armour_seafoam, fur = AR.BY_ID.armour_wolf, metal = AR.BY_ID.armour_blackthorn, crys = AR.BY_ID.armour_crystal_wyrm;
  // 2. the hem over a stepping leg: the left foot lifts 5 units and holds; the hem over it follows within a tenth of a second
  //    (most of the way), at that foot's place across the wrap; the other side stays down
  const fx = -A.W * 0.22;
  for (const [nm, D] of [['cloth', cloth], ['fur', fur], ['metal', metal], ['crystal', crys]]) {
    const s = run(D, seq(30, (i, t) => ({ t, fL: i < 2 ? 0 : 5, fR: 0, fxL: fx, fxR: -fx }))), M = A30.MAT[nm], last = s[s.length - 1], at6 = s[8];
    out.info['hem_' + nm] = [+at6.hl.toFixed(2), +last.hl.toFixed(2), +last.hr.toFixed(2), +last.ul.toFixed(3)];
    ok('hem_' + nm, at6.hl > 5 * M.hem * 0.6 && Math.abs(last.hl - 5 * M.hem) < 0.5 && last.hr < 0.01 && Math.abs(last.ul - (fx - (A.chest.x - A.chest.w / 2)) / A.chest.w) < 1e-6);
  }
  // 3. a landing: in the air (30 units) then down; cloth dips and settles, fur gives (comp) and springs back, metal never gives
  const land = seq(90, (i, t) => ({ t, air: i < 10 ? 30 - i * 3 : 0 }));
  const sc = run(cloth, land), sf = run(fur, land), sm = run(metal, land);
  const mx = (s, k) => Math.max(...s.map(r => r[k])), endv = (s, k) => Math.abs(s[s.length - 1][k]);
  out.info.land = { clothDip: +mx(sc, 'dip').toFixed(2), furComp: +mx(sf, 'comp').toFixed(3), metalComp: mx(sm, 'comp'), capBounce: +mx(sc, 'capY').toFixed(2) };
  ok('landDip', mx(sc, 'dip') > 0.3 && endv(sc, 'dip') < 0.05);
  ok('landFur', mx(sf, 'comp') > 0.02 && endv(sf, 'comp') < 0.005 && mx(sm, 'comp') === 0 && mx(sc, 'capY') > 0.2);
  // 4. a turn: cloth trails, metal does not; metal gets a band of light on a turn, crystal an edge glint
  const turn = seq(40, (i, t) => ({ t, yaw: Math.min(0.5, i * 0.05) }));
  const tc = run(cloth, turn), tm = run(metal, turn), tk = run(crys, turn);
  ok('trail', Math.max(...tc.map(r => Math.abs(r.trail))) > 0.3 && Math.max(...tm.map(r => Math.abs(r.trail))) === 0);
  ok('light', tm[tm.length - 1].hiA > 0.2 && tm[tm.length - 1].hiW > 0.1 && tk[tk.length - 1].hiA > 0.2 && tk[tk.length - 1].hiW < 0.1 && tc[tc.length - 1].hiA === 0);
  // 5. the caps lag their arm and settle on it
  const arm = run(cloth, seq(40, (i, t) => ({ t, aL: i < 2 ? 0 : 0.8 })));
  ok('capLag', arm[3].aL < 0.8 * 0.8 && Math.abs(arm[39].aL - 0.8) < 0.02);
  // 6. on a turn the wrap keeps the body's full width at its place (the far flank covered); its picture slides inside
  const rec = A30.poseRec(), buf = A30.buffer(), D0 = cloth; let cover = true; const sl = [];
  for (const y of [-0.62, -0.3, 0, 0.3, 0.62]) { const q = A30.layout(D0, A30.pose(A, { yaw: y }, rec), buf)[0]; if (Math.abs(q.x - A.chest.x) > 1e-9 || Math.abs(q.w - A.chest.w) > 1e-9) cover = false;
    const wr = A30.wrapRec(); A30.motion({}, D0, { t: 0, yaw: y }, A, wr); sl.push(+wr.slide.toFixed(2)); }
  out.info.slide = sl; ok('turnCover', cover && sl[0] < 0 && sl[4] > 0 && sl[2] === 0 && Math.abs(sl[4]) < A.chest.w / Math.PI);
  //    and the warp keeps the ends where they are (u = 0 and 1 move by the trail and flex only, never the slide)
  const wr2 = A30.wrapRec(); wr2.slide = 9; ok('warpEnds', Math.abs(A30.warpX(wr2, 0, 0.5)) < 1e-9 && Math.abs(A30.warpX(wr2, 1, 0.5)) < 1e-9 && Math.abs(A30.warpX(wr2, 0.5, 0.5) - 9) < 1e-9);
  // 7. Fewer effects: no light, half the trail
  st.lowFx = true; const tl = run(cloth, turn), tml = run(metal, turn); st.lowFx = false;
  const tr = s => Math.max(...s.map(r => Math.abs(r.trail)));
  ok('lowFx', tml.every(r => r.hiA === 0) && Math.abs(tr(tl) / tr(tc) - 0.5) < 0.08);
  return out;
})()`;
const RM_FN = `(async () => {
  const P = window.__pp, A30 = self.ARMOUR30, AR = self.ARMOUR, f = P.formOf(P.st), A = A30.anchor(f, 1), key = {}, wr = A30.wrapRec(), D = AR.BY_ID.armour_seafoam, M = A30.MAT.cloth; let good = true, n = 0;
  for (let i = 0; i < 60; i++) { const Q = { t: i / 60, yaw: Math.min(0.5, i * 0.05), air: i < 10 ? 30 - i * 3 : 0, fL: i % 20 < 10 ? 4 : 0, fR: 0, aL: i > 5 ? 0.7 : 0, aR: 0, sq: Math.sin(i) * 0.06 }; A30.motion(key, D, Q, A, wr);
    if (wr.trail || wr.dip || wr.comp || wr.capY || wr.flex || wr.hiA || Math.abs(wr.hl - Q.fL * M.hem) > 1e-9 || Math.abs(Q.aL - (i > 5 ? 0.7 : 0)) > 1e-9) good = false; n++; }
  return { good, n };
})()`;
(async () => {
  const { browser, page, errors } = await L.launch();
  const seeds = await page.evaluate(L.PETS_FN); await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const r = await page.evaluate(FN);
  await page.emulateMedia({ reducedMotion: 'reduce' }); const rm = await page.evaluate(RM_FN);
  r.ok.reducedMotion = rm.good;
  console.log(JSON.stringify(r.info)); for (const [k, v] of Object.entries(r.ok)) console.log((v ? 'PASS ' : 'FAIL ') + k);
  const pass = Object.values(r.ok).every(Boolean) && !errors.length; if (errors.length) console.log(errors.slice(0, 3));
  console.log(pass ? 'ALL PASS' : 'FAILED'); await browser.close(); process.exit(pass ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
