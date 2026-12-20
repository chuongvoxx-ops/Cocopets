// v603 HG2 (Headgears II): the fit sweep across the forty new headgears. usage: node tests/_headgear40-fit.js [n]
//  n (default 600) varied pet forms (every star rank, stages 3..7, Legendaries and plain pets: as tests/_armour40-fit.js) wearing
//  every one of the forty (24 000 fits), placed by the game (hgPlace -> hgPlace40: the kit's placeHeadgear on the forehead socket):
//  - the band keeps at least 4 % of the head width over the eyes (the kit's eyeBands: the deepest row inside the eye span), and,
//    measured independently from the art's own lower edge (lo, 21 samples), no art inside the eyes' span comes within 3.5 % of
//    the eyes' top (the eyeBands are the kit's finer measurement);
//  - the band's middle meets the head: no higher than 3 % of B under the skull's top (counted: where the eyes sit so high that the
//    clearance wins, the piece rests over the brow instead);
//  - the decorations beside the eyes may hang lower: how far the deepest art outside the eye span reaches (Oni Kabuto's tassels,
//    Kitsune Crest's bells, Orrery Hat's star), reported;
//  - the same with fully open eyes whatever the face (the placement reads the head only: one place a form, every frame).
const L = require('./_headgear40-lib.js');
const N = +(process.argv[2] || 600);
const SWEEP = `((N) => {
  const P = window.__pp, H = self.HEADGEAR, rows = [];
  for (let sd = 1; sd <= N; sd++) { const stars = 1 + (sd % 6), stage = 3 + (Math.floor(sd / 6) % 5);
    const R = P.mulberry32(sd * 7919 + 13), g0 = P.summonGenome(stars, R), line = P.evolveLine(g0.form, stage, R), f = P.cleanForm(line[line.length - 1]) || line[line.length - 1];
    const A = H.anchor(f, 1), B = A.B, S = H.socket40(A, {});
    for (const D of H.ITEMS40) { const Q = H.place(D, A, {}), x0 = Q.ax - D.anchor[0] * Q.w, span = S.eyeHalfSpan / B, band = D.bands.find(b => span <= b[0]), bottom = band ? band[1] : 1;
      const bandClear = (S.eyeTop - (Q.top + Q.h * bottom)) / B;
      // the art's lower edge (lo) over the eye span [cx - span, cx + span] and outside it
      let inLo = -1, outLo = -1; const n = D.lo.length - 1;
      for (let k = 0; k <= n; k++) { const u = k / n, x = x0 + u * Q.w, lo = D.lo[k]; if (lo < 0) continue; if (Math.abs(x - A.cx) <= S.eyeHalfSpan) inLo = Math.max(inLo, lo); else outLo = Math.max(outLo, lo); }
      const inClear = inLo < 0 ? 9 : (S.eyeTop - (Q.top + Q.h * inLo)) / B, outDrop = outLo < 0 ? -9 : ((Q.top + Q.h * outLo) - S.eyeTop) / B;
      rows.push({ sd, id: D.code, bandClear, inClear, outDrop, mid: (Q.low - A.top) / B, topH: (A.top - Q.top) / B, span }); } }
  return rows; })`;
(async () => {
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  const { browser, page, errors } = await L.launch();
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true; });
  const R = await page.evaluate(`${SWEEP}(${N})`);
  const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return +s[Math.floor(p * (s.length - 1))].toFixed(3); };
  const bc = R.map(r => r.bandClear), ic = R.map(r => r.inClear), mid = R.map(r => r.mid), spans = R.map(r => r.span);
  console.log(`     ${R.length} fits on ${N} forms; eye half-span ${q(spans, 0)}..${q(spans, 1)} B (median ${q(spans, 0.5)})`);
  check(bc.every(v => v >= 0.04 - 1e-6), 'the band >= 4 % of B over the eyes on every fit (the kit\'s eyeBands)', { min: q(bc, 0), med: q(bc, 0.5), max: q(bc, 1) });
  const badIn = R.filter(r => r.inClear < 0.035);
  check(!badIn.length, 'measured from the art itself (lo): nothing inside the eye span within 3.5 % of B of the eyes\' top', { n: badIn.length, min: q(ic, 0), eg: badIn.slice(0, 3) });
  const floated = R.filter(r => r.mid < 0.03 - 1e-6);
  console.log(`     the band's middle at ${q(mid, 0)}..${q(mid, 1)} B under the skull's top (median ${q(mid, 0.5)}); higher than 3 % (eyes too high for the floor): ${floated.length} fits`);
  check(floated.length <= R.length * 0.01, 'the band meets the head (middle no higher than 3 % under the skull\'s top) on at least 99 % of fits', floated.length);
  check(R.every(r => r.mid < 0.6), 'never sunk over the face (middle within 0.6 B of the skull\'s top)', q(mid, 1));
  for (const code of ['HF04', 'HF05', 'HM05']) { const S = R.filter(r => r.id === code), od = S.map(r => r.outDrop), bcs = S.map(r => r.bandClear);
    console.log(`     ${code}: band over the eyes ${q(bcs, 0)}..${q(bcs, 1)} B; the art outside the eye span reaches ${q(od, 0)}..${q(od, 1)} B below the eyes' top (median ${q(od, 0.5)}: negative = above)`); }
  check(!errors.length, 'no page errors', errors.slice(0, 3));
  await browser.close();
  console.log(fails.length ? `FAIL headgear40-fit (${fails.length})` : 'PASS headgear40-fit');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
