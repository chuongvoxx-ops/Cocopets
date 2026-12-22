// (BH) Bahamut's footprint in a real dungeon on the phone's screen (390 x 844), state by state, with the REAL model (BAHA_GL, GL forced): for
// hover, flight, each attack at its widest moment and the ultimate's phases, the model's own bounds() of the drawn frame (px, and as a share of
// the screen's width), how far his body's heading is turned from the camera (the wings must stay presented, never a line), and what he covers:
// the pet's box, the HUD's top bar. A still of every state is written to OUT.
// usage: HTML=test.html GL=1 OUT=/dir node tests/_bahamut-size.js   (GL=1 is needed: without it the stand-in rig is measured, and the test says so)
const L = require('./_bahamut-lib.js'); const fs = require('fs'), path = require('path');
(async () => {
  const OUT = path.resolve(process.env.OUT || '/home/claude/work/baha-moves/size'); fs.mkdirSync(OUT, { recursive: true });
  const T = await L.open({ gl: !!process.env.GL, dpr: +(process.env.DPR || 1) }), page = T.page; const fails = [], ok = (c, m) => { if (!c) fails.push(m); return c; };
  console.log('setup', JSON.stringify({ painter: T.setup.gl, model: T.setup.model ? 'BAHA_GL' : 'stand-in rig' }));
  await page.evaluate(() => { const B = window.__BH, G = window.BAHA_GL; B.rec = { X: 0, Y: 0, size: 0, n: 0, fail: 0 };
    if (G && !G.__rec) { const d0 = G.draw; G.draw = function (c, X, Y, size, S, o) { const r = d0.apply(this, arguments); if (S && S._bh !== undefined || true) { B.rec.X = X; B.rec.Y = Y; B.rec.size = size; B.rec.S = S; if (r) B.rec.n++; else B.rec.fail++; } return r; }; G.__rec = 1; }
    B.measure = () => { const a = B.a(), H2 = B.AN.bh.H2, X = { sx: H2.sx, sy: H2.sy, W: H2.X && H2.X.W, H: H2.X && H2.X.H }, S = a.bhS, R = B.rec, M = window.BAHA_MOVES; if (!S) return null; const size = R.size || a.bhSz || 0, bd = (G && G.usable() ? G.bounds(size, S) : null) || M.bounds(size, S), cv = document.getElementById('arcCanvas'), W = X.W ? X.W() : cv.clientWidth, Hh = X.H ? X.H() : cv.clientHeight, Tz = X.sx(B.me.x + 1) - X.sx(B.me.x);
      const X0 = R.n ? R.X : X.sx(a.x), Y0 = R.n ? R.Y : X.sy(a.y), px = X.sx(B.me.x), py = X.sy(B.me.y), l = X0 + bd.x0, r = X0 + bd.x1, t = Y0 + bd.y0, b = Y0 + bd.y1;
      /* the heading the model was given: 90 deg = facing the camera; how far from it */
      const hd = (S.face < 0 ? Math.PI - S.yaw * Math.PI / 2 : S.yaw * Math.PI / 2) + 0, off = Math.abs(Math.atan2(Math.sin(hd - Math.PI / 2), Math.cos(hd - Math.PI / 2))) * 180 / Math.PI;
      const pet = { l: px - Tz * 0.5, r: px + Tz * 0.5, t: py - Tz * 1.15, b: py + Tz * 0.15 }, ovx = Math.max(0, Math.min(r, pet.r) - Math.max(l, pet.l)), ovy = Math.max(0, Math.min(b, pet.b) - Math.max(t, pet.t));
      return { w: Math.round(bd.x1 - bd.x0), h: Math.round(bd.y1 - bd.y0), share: +((bd.x1 - bd.x0) / W).toFixed(2), l: Math.round(l), r: Math.round(r), t: Math.round(t), b: Math.round(b), W, H: Hh, tile: +Tz.toFixed(1), size: +size.toFixed(1), off: +off.toFixed(0), yaw: +S.yaw.toFixed(2), face: S.face, bank: +S.bank.toFixed(2), pitch: +S.pitch.toFixed(2), spin: +(S.spin || 0).toFixed(2), z: +S.z.toFixed(2), alpha: +S.alpha.toFixed(2),
        petBox: +(ovx * ovy / (Tz * Tz * 1.3)).toFixed(2), dx: +((X0 - px) / Tz).toFixed(2), dy: +((Y0 - py) / Tz).toFixed(2), drawn: R.n, standIn: R.fail, model: !!(G && G.usable()) }; }; });
  const PACK = [[3.0, -2.4], [3.6, 1.6], [-2.4, 2.2], [1.4, 2.8], [-2.6, -1.2], [2.6, 0.2]];
  const shot = async (name, fn, arg) => { const r = await page.evaluate(fn, arg); const d = await page.evaluate(() => { const B = window.__BH; const q = B.draw(); return { e: q.e || null, m: B.measure() }; }); if (d.e) fails.push(name + ': draw ' + d.e); await page.screenshot({ path: path.join(OUT, name + '.png') });
    const m = d.m; console.log(name.padEnd(14) + (m ? ` ${m.w} x ${m.h} px = ${(m.share * 100).toFixed(0)}% of ${m.W}  box x ${m.l}..${m.r} y ${m.t}..${m.b}  from the camera ${m.off} deg (face ${m.face} yaw ${m.yaw} spin ${m.spin} bank ${m.bank} pitch ${m.pitch})  z ${m.z} alpha ${m.alpha}  at ${m.dx},${m.dy} tiles from the pet, covering ${(m.petBox * 100).toFixed(0)}% of its box  ${m.model ? 'model' : 'STAND-IN'}` : ' no pose') + (r ? '  ' + JSON.stringify(r) : '')); return m; };
  const R = {};
  // hover beside the pet, no enemy; then enemies on either side (his heading turns to them: the wings must stay presented)
  R.hover = await shot('hover', () => { const B = window.__BH; B.place([]); const a = B.summon(3, { hold: true }); a.bh.thinkT = 1e9; B.step(2.5); a.life = 25; });
  /* (BH-anim) the wings flap now, so the hover's width is a range: measured through two strokes (its mean is what is held to 60..70%; the widest and narrowest instants are reported) */
  const HV = await page.evaluate(() => { const B = window.__BH, a = B.a(), G = window.BAHA_GL, M = window.BAHA_MOVES, W = document.getElementById('arcCanvas').clientWidth, o = {}; let mn = 1e9, mx = 0, s = 0, n = 0; for (let i = 0; i < 80; i++) { a.life = 25; a.bh.thinkT = 1e9; B.step(1 / 30, 1 / 30); const size = B.AN.bh.H2.szPx(a), bd = (G && G.usable() ? G.bounds(size, a.bhS, o) : null) || M.bounds(size, a.bhS), w = (bd.x1 - bd.x0) / W; mn = Math.min(mn, w); mx = Math.max(mx, w); s += w; n++; } return { min: +mn.toFixed(3), max: +mx.toFixed(3), mean: +(s / n).toFixed(3) }; });
  console.log('hover through two strokes: width ' + (HV.min * 100).toFixed(0) + '..' + (HV.max * 100).toFixed(0) + '% of the screen, mean ' + (HV.mean * 100).toFixed(0) + '%');
  R.hoverR = await shot('hover-right', (P) => { const B = window.__BH; B.place(P.map(q => [Math.abs(q[0]) + 0.6, q[1]])); const a = B.a(); a.bh.thinkT = 1e9; a.life = 25; B.step(1.6); }, PACK);
  R.hoverL = await shot('hover-left', (P) => { const B = window.__BH; B.place(P.map(q => [-Math.abs(q[0]) - 0.6, q[1]])); const a = B.a(); a.bh.thinkT = 1e9; a.life = 25; B.step(1.6); }, PACK);
  R.hoverUp = await shot('hover-up', (P) => { const B = window.__BH; B.place([[0.4, -4.2], [-1.2, -3.6], [1.6, -3.4]]); const a = B.a(); a.bh.thinkT = 1e9; a.life = 25; B.step(1.6); }, PACK);
  // flight: the pet runs, he follows
  R.fly = await shot('flight', () => { const B = window.__BH; B.place([]); const a = B.a(); a.life = 25; const hx = B.home.x; for (let i = 0; i < 40; i++) { B.home.x = hx + 2.2 * Math.sin(i / 40 * 3.1); B.step(1 / 30, 1 / 30); a.life = 25; } B.homeX0 = hx; });
  await page.evaluate(() => { const B = window.__BH; B.home.x = B.homeX0; B.step(1.2); });
  // each attack at marked moments, on both sides
  const CAST = async (name, kind, lay, at, o2) => { for (const side of [1, -1]) { for (const t of at) { R[name + (side > 0 ? 'R' : 'L') + t] = await shot(`${name}-${side > 0 ? 'right' : 'left'}-${String(t).replace('.', '')}`, ({ kind, lay, t, side, o2 }) => { const B = window.__BH, M = B.AN.bh; B.place(lay.map(q => [q[0] * side, q[1]].concat(q[2] ? [q[2]] : []))); const a = B.a(); a.life = 25; a.bh.thinkT = 1e9; if (a.bh.act) M.interrupt(a); B.step(0.8); a.life = 25; a.bh.cd[kind] = 0;
          const o = kind === 'cross' ? { m: B.mons[0] } : kind === 'star' ? (o2 && o2.lone ? { m: B.mons[0] } : { mode: 'pack', x: B.me.x + 3.0 * side, y: B.me.y - 0.4 }) : kind === 'sweep' ? null : null; if (kind === 'sweep') { a.x = B.me.x + 0.3 * side; a.y = B.me.y - 0.4; }
          if (!M.cast(a, kind, o)) return { err: 'refused' }; let tt = 0, reach = 0; const AW = { x: 0, y: 0, z: 0 }; while (tt < t - 1e-6) { B.step(1 / 60); tt += 1 / 60; a.life = 25; a.bh.thinkT = 1e9; if (kind === 'sweep' && tt > 0.3 && M.anW(a, 'tailTip', AW)) reach = Math.max(reach, Math.abs(AW.x - a.x)); }
          return kind === 'sweep' && t > 0.6 ? { tailReachTiles: +reach.toFixed(2), sweepR: M.CFG.sweep.R } : null; }, { kind, lay, t, side, o2: o2 || null }); } } };
  await CAST('cross', 'cross', [[3.6, 0.2]], [0.24, 0.46]);
  await CAST('bind', 'bind', PACK.map(q => [Math.abs(q[0]) + 0.4, q[1]]), [0.45, 1.0]);
  await CAST('sweep', 'sweep', [[1.6, 0.6], [-1.4, 1.2], [0.4, -1.8], [-1.8, -0.6]], [0.2, 0.45, 0.7]);
  await CAST('star', 'star', PACK.map(q => [Math.abs(q[0]) + 0.4, q[1]]), [0.3, 0.8]);
  // the ultimate's phases
  await page.evaluate((P) => { const B = window.__BH; B.place(P); const a = B.a(); if (a.bh.act) B.AN.bh.interrupt(a); a.bh.thinkT = 1e9; a.life = 0.02; let n = 0; while (n < 600 && !(B.AN.bh.ult && B.AN.bh.ult.state)) { B.step(1 / 60); n++; } }, PACK);
  for (const t of [0.5, 1.6, 2.9, 3.5, 3.9, 4.6, 5.6]) R['ult' + t] = await shot('ult-' + String(t).replace('.', ''), (t) => { const B = window.__BH, J = B.AN.bh.ult.state; if (!J) return { err: 'over' }; while (J.t < t && !J.ended) B.step(1 / 60); return null; }, t);
  // what must hold: with the real model he is imposing at hover (60..70% of the width), never a line (his heading within 40 deg of the camera in every state but the sweep's turn), never over the pet
  const model = R.hover && R.hover.model; if (!model) console.log('(the stand-in rig was measured: run with GL=1 on a build that has BAHA_GL)');
  else { { const tr = Object.values(R).map(m => m && m.tailReachTiles).filter(v => v > 0); void tr; }
    ok(HV.mean >= 0.6 && HV.mean <= 0.7 && HV.max <= 0.76, 'hover: his span is ' + (HV.min * 100).toFixed(0) + '..' + (HV.max * 100).toFixed(0) + '% of the screen width through a stroke, mean ' + (HV.mean * 100).toFixed(0) + '% (wanted a mean of 60..70, never over 76)');
    for (const k of Object.keys(R)) { const m = R[k]; if (!m) continue; if (!/^sweep/.test(k)) ok(m.off <= 40, k + ': turned ' + m.off + ' deg from the camera (edge-on)'); if (/^hover|^fly/.test(k)) ok(m.petBox <= 0.15, k + ': he covers ' + (m.petBox * 100).toFixed(0) + '% of the pet'); ok(m.standIn === 0 || m.drawn > 0, k + ': the model did not draw'); } }
  ok(!T.errors.length, 'page errors: ' + T.errors.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'size.json'), JSON.stringify(R, null, 1)); console.log(fails.length ? 'FAIL\n  ' + fails.join('\n  ') : 'PASS'); await T.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
