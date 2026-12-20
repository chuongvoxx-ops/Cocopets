// (v607 AK) hit 8's fire hoop reads as ONE continuous ring (the user, v606 on an iPhone: "the big fire ring isn't continuous, there are
// gaps there"). The game's own runtime (DunWeapon + ANKLETS_RT, no dungeon) is driven through the eight-hit chain on a black canvas, and the
// hoop is drawn the way the battle draws it: its rear half (drawEnt, under the pet), a stand-in pet (an opaque disc), then the front half
// (fxGPU on the FGFX painter, or fx2D). At several moments (the merge's end, the hold, just before and just after the crossing, the
// break-up), on the GPU and in 2D, for a level and a diagonal flight, the band is sampled along its own ellipse (360 angles; at each the
// brightest pixel across the band's middle third): no angular sector may fall dark (the smoothed profile's minimum >= 0.55 of its median),
// except the rear half where the pet covers it; the front half must show OVER the pet before the crossing.
// usage: HTML=test.html [OUT=/abs/prefix] node tests/_anklets-hoop.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.setDefaultTimeout(600000);
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Anklets GL|Nidhogg GFX/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__WP_GL = 1; window.__NG_GL = 1; window.__AK_GL = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 600000 });
  const out = await page.evaluate(async () => {
    const P = window.__pp; P.quickStart('Bot'); const st = P.st, W = window.WEAPONS, R = [], ok = (n, c, i) => R.push([c ? 'PASS' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)]);
    const FG = self.NIDHOGG_MOVES.FGFX, gpu = FG.usable(); ok('the FGFX painter is usable (the GPU path is tested)', gpu);
    const CW = 520, CH = 400, TZ = 80, CE = 0.835, shots = {};
    const mk = (tgt) => { const me = { x: 0, y: 0, ax: 1, ay: 0, dead: false, r: 0.3, face: 1, z: 0 }, g = { t: 0, won: false }, mons = [{ x: tgt[0], y: tgt[1], r: 0.38, hp: 1e9, maxhp: 1e9, i: 0 }];
      const H = { me, g, mons, pet: () => st, los: () => true, solidAt: () => false, clear: () => true, hazardAt: () => false, part() {}, ring() {}, sparks() {}, text() {}, shake() {}, sfx: { note() {}, hiss() {}, chime() {}, whoosh() {} }, vehOn: () => false, fd: () => null, shotSpeed: () => 11, elCol: () => '#FFFFFF',
        hitMon: (m, d) => d, sx: x => x * TZ + 150, sy: y => y * TZ + 190, Tz: () => TZ, size: () => 0.8 };
      const w = W.newW(W.BY_ID.AN10, 'test'); w.k = 10; H.wep = () => w; const D = window.DunWeapon.create(H); D.update(0); return { H, D, me, g, mons }; };
    // the chain to hit 8's commit
    const toHoop = (h) => { let n = 0, next = 0; for (let f = 0; f < 2400 && !h.D.AK.A.hoop; f++) { if (n < 8 && h.g.t >= next) { h.D.onNormal({ id: ++n, Sa: 100, T: 0.5, A: { t: h.mons[0], a: 0 }, el: 'spark' }); next = h.g.t + 0.5; } h.g.t += 1 / 240; h.D.update(1 / 240); } return h.D.AK.A.hoop; };
    const stepTo = (h, t) => { while (h.g.t < t - 1e-9) { const dt = Math.min(1 / 240, t - h.g.t); h.g.t += dt; h.D.update(dt); } };
    // the band's centre line on screen (hoopPt, as the runtime draws it), the pet's disc
    const rim = (h, th) => { const Hh = h.D.AK.A.hoop, a = Math.sin(th) * Hh.R, b = Math.cos(th) * Hh.Rb, U = Hh.ma[0] * a + Hh.mb[0] * b, V = Hh.ma[1] * a + Hh.mb[1] * b;
      return { X: h.H.sx(Hh.cx + U), Y: h.H.sy(Hh.cy + V * 0.02) - (Hh.cz - V / CE) * TZ * CE, d: V }; };
    const petDisc = h => ({ X: h.H.sx(h.me.x), Y: h.H.sy(h.me.y) - 0.8 * 0.5 * TZ * CE, r: 0.8 * 0.42 * TZ });
    function render(h, mode) {
      const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, CW, CH);
      window.__DUN_GL = mode === 'gpu' ? 1 : 0; const AK = h.D.AK, A = AK.A;
      // the battle's order: the depth-sorted entities (the rear half among them, before the pet), the pet, then the effects layer (the front half)
      const ents = AK.ents([]).filter(e => e[1].hoopRear); for (const e of ents) AK.drawEnt(c, e[1]);
      const pd = petDisc(h); c.fillStyle = '#3A3550'; c.beginPath(); c.arc(pd.X, pd.Y, pd.r, 0, Math.PI * 2); c.fill();
      if (mode === 'gpu') { const Q = FG.begin(c, null); AK.fxGPU(c, Q); FG.flush(c); } else AK.fx2D(c);
      window.__DUN_GL = 1; return { cv, c, pd };
    }
    // the angular profile: at each of 360 angles, the brightest pixel across the band's middle (+-0.3 of its width) along the normal
    function profile(h, cv, pd) {
      const px = cv.getContext('2d').getImageData(0, 0, CW, CH).data, Hh = h.D.AK.A.hoop, hw = Hh.tw * TZ * 1.35, N = 360, prof = [], side = [], inPet = [];
      for (let i = 0; i < N; i++) { const th = i / N * Math.PI * 2, p = rim(h, th), p1 = rim(h, th + 1e-3), tx = p1.X - p.X, ty = p1.Y - p.Y, tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl; let best = 0;
        for (let s = -0.3; s <= 0.3001; s += 0.05) { const x = Math.round(p.X + nx * hw * s), y = Math.round(p.Y + ny * hw * s); if (x < 0 || y < 0 || x >= CW || y >= CH) continue; const o = (y * CW + x) * 4, L = 0.3 * px[o] + 0.59 * px[o + 1] + 0.11 * px[o + 2]; if (L > best) best = L; }
        prof.push(best); side.push(p.d >= 0 ? 1 : 0); inPet.push(Math.hypot(p.X - pd.X, p.Y - pd.Y) < pd.r + hw * 0.9 ? 1 : 0); }
      return { prof, side, inPet };
    }
    // the check: smoothed over +-3 degrees; the darkest sector against the median; the rear under the pet is skipped (and, once crossed, all of it)
    function judge(P2, crossed) {
      const N = P2.prof.length, sm = P2.prof.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += P2.prof[(i + k + N) % N]; return s / 7; });
      const keep = sm.map((_, i) => !(P2.inPet[i] && (crossed || !P2.side[i]))), vals = sm.filter((_, i) => keep[i]).slice().sort((a, b) => a - b), med = vals[vals.length >> 1] || 0;
      let mi = 1e9, at = -1; sm.forEach((v, i) => { if (keep[i] && v < mi) { mi = v; at = i; } });
      // the front half over the pet (before the crossing): bright there too
      let overPet = null; if (!crossed) { const fp = sm.filter((_, i) => P2.inPet[i] && P2.side[i]); if (fp.length) overPet = Math.min(...fp) / (med || 1); }
      return { med: +med.toFixed(1), min: +mi.toFixed(1), ratio: +(mi / (med || 1)).toFixed(2), at, overPet: overPet == null ? null : +overPet.toFixed(2) };
    }
    const cases = [['level', [2.6, 0]], ['diagonal', [1.9, 1.5]]];
    for (const [nm, tgt] of cases) {
      const h = mk(tgt); const Hh0 = toHoop(h); if (!Hh0) { ok(nm + ': the hoop appears on hit 8', false); continue; }
      const t0 = Hh0.t0, tm = Hh0.tm, tl = Hh0.tl, tb0 = Hh0.tb0, tb1 = Hh0.tb1;
      // the moments: the merge three quarters done, its end, the hold, the flight just before the crossing (the pet inside the hoop), just after, the break-up
      const plan = [['merge', t0 + 0.85 * (tm - t0)], ['merged', tm + 0.002], ['hold', (tm + tl) / 2], ['precross', null], ['crossed', null], ['breakup', tb0 + 0.25 * (tb1 - tb0)]];
      for (const [mom, tt] of plan) {
        if (mom === 'precross') { stepTo(h, tl + 0.002); let guard = 0; const A = h.D.AK.A; while (A.hoop && !A.hoop.crossed && guard++ < 400) { const sv = { t: h.g.t }; const Hh = A.hoop, fl = A.fl; if (fl && ((h.me.x - Hh.cx) * fl.P.ux + (h.me.y - Hh.cy) * fl.P.uy) > -0.12) break; h.g.t += 1 / 480; h.D.update(1 / 480); } }
        else if (mom === 'crossed') { let guard = 0; const A = h.D.AK.A; while (A.hoop && !A.hoop.crossed && guard++ < 800) { h.g.t += 1 / 480; h.D.update(1 / 480); } h.g.t += 1 / 60; h.D.update(1 / 60); }
        else stepTo(h, tt);
        const A = h.D.AK.A; if (!A.hoop) { ok(`${nm} ${mom}: the hoop is there`, false); continue; }
        if (mom === 'precross' || mom === 'crossed') ok(`${nm} ${mom}: the pet is flying through`, !!A.fl && A.hoop.crossed === (mom === 'crossed'), { fl: !!A.fl, crossed: A.hoop.crossed });
        for (const mode of gpu ? ['gpu', '2d'] : ['2d']) {
          const { cv, pd } = render(h, mode), P2 = profile(h, cv, pd), J = judge(P2, A.hoop.crossed);
          ok(`${mode} ${nm} ${mom}: the ring is continuous (no dark sector: min/median >= 0.55)`, J.med > 25 && J.ratio >= 0.55, J);
          if (J.overPet != null) ok(`${mode} ${nm} ${mom}: the front half shows over the pet`, J.overPet >= 0.5, J.overPet);
          shots[`${mode}-${nm}-${mom}`] = cv.toDataURL('image/png');
        }
      }
    }
    return { R, shots };
  });
  if (process.env.OUT) { for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(`${process.env.OUT}-${k}.png`, Buffer.from(v.split(',')[1], 'base64')); console.log('shots', process.env.OUT + '-*.png', Object.keys(out.shots).length); }
  for (const r of out.R) console.log(r.join(' ')); const nf = out.R.filter(r => r[0] === 'FAIL').length; console.log(`${out.R.length - nf}/${out.R.length} passed; page errors ${errors.length}`, JSON.stringify(errors.slice(0, 4)));
  await browser.close(); process.exit(nf || errors.length ? 1 : 0);
})();
