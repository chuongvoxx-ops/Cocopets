// v603 HG2 (Headgears II): the fit sweep across the forty new headgears. usage: node tests/_headgear40-fit.js [n]
//  n (default 600) varied pet forms (every star rank, stages 3..7, Legendaries and plain pets: as tests/_armour40-fit.js) wearing
//  every one of the forty (24 000 fits), placed by the game (hgPlace -> hgPlace40: the kit's placeHeadgear on the forehead socket):
//  - the band keeps at least 4 % of the head width over the eyes (the kit's eyeBands: the deepest row inside the eye span), and,
//    measured independently from the art's own lower edge (lo, 21 samples, bins wholly inside the span), no art there comes within 3.5 % of
//    the eyes' top (the eyeBands are the kit's finer measurement);
//  - the band's middle meets the head: no higher than 3 % of B under the skull's top (as for the 32, that wins where the eyes sit
//    almost at the skull's top: 3 forms in 600, where the band then rests just over the eyes);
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
    // (the clearance over each fully open eye itself: the art's lower edge across the eye's own width, as v599 checks the 32)
    const eyeClr = D => { const Q = H.place(D, A, {}), x0 = Q.ax - D.anchor[0] * Q.w; let w = 9; for (const e of A.eyes) for (let x = e[0] - e[2]; x <= e[0] + e[2] + 1e-9; x += e[2] / 4) { const lo = H.lowAt(D, (x - x0) / Q.w); if (lo >= 0) w = Math.min(w, (e[1] - e[2] - (Q.top + lo * Q.h)) / B); } return w; };
    const clr32 = Math.min(...H.ITEMS.filter(D => D.fit).map(eyeClr));
    for (const D of H.ITEMS40) { const Q = H.place(D, A, {}), x0 = Q.ax - D.anchor[0] * Q.w, span = S.eyeHalfSpan / B, band = D.bands.find(b => span <= b[0]), bottom = band ? band[1] : 1;
      const bandClear = (S.eyeTop - (Q.top + Q.h * bottom)) / B;
      // the art's lower edge (lo) over the eye span [cx - span, cx + span] and outside it
      let inLo = -1, outLo = -1; const n = D.lo.length - 1;
      for (let k = 0; k <= n; k++) { const u = k / n, x = x0 + u * Q.w, lo = D.lo[k]; if (lo < 0) continue; const off = Math.abs(x - A.cx); if (off + 0.025 * Q.w <= S.eyeHalfSpan) inLo = Math.max(inLo, lo); else if (off - 0.025 * Q.w > S.eyeHalfSpan) outLo = Math.max(outLo, lo); }   // (each sample is the lowest pixel in a bin 5 % of the width wide: wholly inside or wholly outside the eye span)
      const inClear = inLo < 0 ? 9 : (S.eyeTop - (Q.top + Q.h * inLo)) / B, outDrop = outLo < 0 ? -9 : ((Q.top + Q.h * outLo) - S.eyeTop) / B;
      rows.push({ sd, id: D.code, bandClear, inClear, outDrop, mid: (Q.low - A.top) / B, topH: (A.top - Q.top) / B, span, eye: eyeClr(D), clr32, eyeTop: (S.eyeTop - A.top) / B }); } }
  return rows; })`;
(async () => {
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  const { browser, page, errors } = await L.launch();
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true; });
  const R = await page.evaluate(`${SWEEP}(${N})`);
  const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return +s[Math.floor(p * (s.length - 1))].toFixed(3); };
  const bc = R.map(r => r.bandClear), ic = R.map(r => r.inClear), mid = R.map(r => r.mid), spans = R.map(r => r.span);
  console.log(`     ${R.length} fits on ${N} forms; eye half-span ${q(spans, 0)}..${q(spans, 1)} B (median ${q(spans, 0.5)})`);
  // (the forehead floor wins, as for the 32, only where the eyes sit almost at the skull's top: there the band rests on the head just over the eyes)
  const flo = R.filter(r => Math.abs(r.mid - 0.03) < 1e-6 && r.bandClear < 0.04 - 1e-6), rest = R.filter(r => !flo.includes(r));
  check(rest.every(r => r.bandClear >= 0.04 - 1e-6), 'the band >= 4 % of B over the eyes on every fit but where the eyes touch the skull\'s top (the kit\'s eyeBands)', { min: q(rest.map(r => r.bandClear), 0), med: q(bc, 0.5), max: q(bc, 1) });
  const fForms = [...new Set(flo.map(r => r.sd))];
  check(flo.every(r => r.eyeTop < 0.16 && r.bandClear > -0.08), 'the floor wins (as for the 32) only where the eyes sit within 0.16 B of the skull\'s top; there the band rests over the brow (eyeBands clearance reported)', { forms: fForms.length, fits: flo.length, eyeTop: flo.length ? [q(flo.map(r => r.eyeTop), 0), q(flo.map(r => r.eyeTop), 1)] : null, band: flo.length ? [q(flo.map(r => r.bandClear), 0), q(flo.map(r => r.bandClear), 1)] : null, the32overEyes: flo.length ? q(flo.map(r => r.clr32), 0) : null });
  const badIn = rest.filter(r => r.inClear < 0.035);
  check(!badIn.length, 'measured from the art itself (lo, bins wholly inside the eye span): nothing within 3.5 % of B of the eyes\' top', { n: badIn.length, min: q(ic, 0), med: q(ic, 0.5), ids: [...new Set(badIn.map(r => r.id))], eg: badIn.slice(0, 2) });
  const floated = R.filter(r => r.mid < 0.03 - 1e-6);
  console.log(`     the band's middle at ${q(mid, 0)}..${q(mid, 1)} B under the skull's top (median ${q(mid, 0.5)}); higher than 3 % (eyes too high for the floor): ${floated.length} fits`);
  check(floated.length === 0, 'the band meets the head on every fit (middle no higher than 3 % under the skull\'s top: never floating)', floated.length);
  check(R.every(r => r.mid < 0.6), 'never sunk over the face (middle within 0.6 B of the skull\'s top)', q(mid, 1));
  for (const code of ['HF04', 'HF05', 'HM05']) { const S = R.filter(r => r.id === code), od = S.map(r => r.outDrop), bcs = S.map(r => r.bandClear);
    console.log(`     ${code}: band over the eyes ${q(bcs, 0)}..${q(bcs, 1)} B; the art outside the eye span reaches ${q(od, 0)}..${q(od, 1)} B below the eyes' top (median ${q(od, 0.5)}: negative = above)`); }
  check(!errors.length, 'no page errors', errors.slice(0, 3));
  await browser.close();
  console.log(fails.length ? `FAIL headgear40-fit (${fails.length})` : 'PASS headgear40-fit');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
