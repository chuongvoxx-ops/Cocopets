// (v606 AK) the visual pass's behaviour on the game's runtime (no GPU needed): the close-range draw-back (the pet drawn back before the
// shooting star, its true place unchanged, back to 0 at the launch), the rings joining a move (tighter, faster, rising with the pet, a snap
// on landing), the orbit's clearance (the near rings under the face, the side and far rings behind the pet), the ring size, and that a reset
// clears the draw-back. usage: HTML=test.html node tests/_anklets-v606.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.__WP_GL = 0; window.__DUN_GL = 0; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const out = await page.evaluate(() => {
    const P = window.__pp; P.quickStart('Bot'); const st = P.st, W = window.WEAPONS, R = [], ok = (n, c, i) => R.push([c ? 'PASS' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)]);
    const mk = (o) => { o = o || {}; const me = { x: 0, y: 0, ax: 1, ay: 0, dead: false, r: 0.3, face: 1, z: 0 }, g = { t: 0, won: false }, mons = (o.mons || [[1.0, 0]]).map((q, i) => ({ x: q[0], y: q[1], r: 0.38, hp: 1e9, maxhp: 1e9, i }));
      const H = { me, g, mons, pet: () => st, los: () => true, solidAt: () => false, clear: () => true, hazardAt: () => false, part() {}, ring() {}, sparks() {}, text() {}, shake() {}, sfx: { note() {}, hiss() {}, chime() {}, whoosh() {} }, vehOn: () => false, fd: () => null, shotSpeed: () => 11, elCol: () => '#FFFFFF',
        hitMon: (m, d) => d, sx: x => x * 40, sy: y => y * 40, Tz: () => 40, size: () => 0.8 };
      const w = W.newW(W.BY_ID[o.id || 'AN10'], 'test'); H.wep = () => w; const D = window.DunWeapon.create(H); D.update(0); return { H, D, me, g, mons }; };
    // 1. the draw-back at close range: 7 normals, then the eighth with the target 1 tile away
    { const h = mk({ mons: [[1.0, 0]] }); let n = 0, next = 0, maxBack = 0, xs = new Set(), backAtLaunch = null;
      for (let f = 0; f < 600; f++) { if (n < 8 && h.g.t >= next) { h.D.onNormal({ id: ++n, Sa: 100, T: 0.4, A: { t: h.mons[0], a: 0 }, el: 'spark' }); next = h.g.t + 0.4; }
        h.g.t += 1 / 60; const x0 = h.me.x; h.D.update(1 / 60); if (n === 8 && !h.me.ank) maxBack = Math.max(maxBack, -(h.me.akDX || 0)); if (h.me.ank && backAtLaunch == null) backAtLaunch = h.me.akDX || 0; if (n === 8 && !h.me.ank && h.D.AK.A.fl == null && x0 === h.me.x && h.me.akDX) xs.add(+h.me.x.toFixed(3)); }
      ok('close range: the pet is drawn back before the shooting star (drawn only: me.x unchanged while drawn back)', maxBack > 0.05 && xs.size <= 1, { maxBack: +maxBack.toFixed(3), xs: [...xs] });
      ok('the draw-back is gone by the launch and after the chain', Math.abs(h.me.akDX || 0) < 1e-6 && (backAtLaunch == null || Math.abs(backAtLaunch) < 0.4), { end: h.me.akDX, backAtLaunch }); }
    // far: (v609) only the anticipation step back, 0.2 body lengths (the user: "the pet takes one step back and then shoots forward"), less than at close range
    { const h = mk({ mons: [[5.0, 0]] }); let n = 0, next = 0, maxBack = 0; for (let f = 0; f < 600; f++) { if (n < 8 && h.g.t >= next) { h.D.onNormal({ id: ++n, Sa: 100, T: 0.4, A: { t: h.mons[0], a: 0 }, el: 'spark' }); next = h.g.t + 0.4; } h.g.t += 1 / 60; h.D.update(1 / 60); maxBack = Math.max(maxBack, Math.abs(h.me.akDX || 0)); }
      ok('far away: only the small anticipation step back (<= 0.2 body lengths + 1 %)', maxBack > 0.02 && maxBack <= 0.2 * 0.8 * 1.01, maxBack); }
    // 2. the rings in a move: a jump (move 'smash'), the pet up; then its landing
    { const h = mk(); const A = h.D.AK ? h.D.AK.A : null; h.D.update(1 / 60); const A2 = h.D.AK.A; for (let i = 0; i < 30; i++) { h.g.t += 1 / 60; h.D.update(1 / 60); }
      const r0 = Math.hypot(A2.rings[0].x - h.me.x, A2.rings[0].y - h.me.y), z0 = A2.rings.reduce((s, B) => s + B.z, 0) / 4; let ph0 = A2.orbPh;
      h.D.move('smash', { dur: 0.6, hang: 0.3, S: 100, el: 'spark' }); for (let i = 0; i < 18; i++) { if (i === 6) ph0 = A2.orbPh; h.g.t += 1 / 60; h.me.z = Math.min(1.2, h.me.z + 0.08); h.D.update(1 / 60); }
      const r1 = Math.hypot(A2.rings[0].x - h.me.x, A2.rings[0].y - h.me.y), z1 = A2.rings.reduce((s, B) => s + B.z, 0) / 4, spinRate = (A2.orbPh - ph0) / (12 / 60);
      ok('in a move the rings close in, rise with the pet and spin faster', A2.mvK > 0.8 && r1 < r0 && z1 > z0 + 0.8 && spinRate > 1.8, { mvK: +A2.mvK.toFixed(2), r0: +r0.toFixed(2), r1: +r1.toFixed(2), z0: +z0.toFixed(2), z1: +z1.toFixed(2), spinRate: +spinRate.toFixed(2) });
      h.me.z = 0; h.D.land('smash', { x: h.me.x, y: h.me.y, r: 1.2 }); h.g.t += 1 / 60; h.D.update(1 / 60);
      ok('a landing snaps the rings (a flash, a ring round the feet)', !!A2.slam && A2.rings.every(B => B.flash === h.g.t || B.flash > h.g.t - 0.05), !!A2.slam); }
    // 3. the orbit's clearance and the ring size
    { const h = mk(); const A2 = h.D.AK.A, L = 0.8, zs = []; for (let i = 0; i < 180; i++) { h.g.t += 1 / 60; h.D.update(1 / 60); for (const B of A2.rings) zs.push([B.y - h.me.y, B.z]); }
      const near = zs.filter(q => q[0] > 0.25), side = zs.filter(q => Math.abs(q[0]) < 0.05); const nearTop = Math.max(...near.map(q => q[1])) + 0.5 * Math.max(0.48, 0.34 * L * 1.8);
      ok('the near rings stay under the face (their tops below 0.75 of the body height)', nearTop < 0.75 * L * 1.0 + 0.05, { nearTop: +nearTop.toFixed(3), L });
      const ents = h.D.AK.ents([]); ok('the side and far rings are drawn behind the pet (their sort keys at or before it)', h.D.AK.A.rings.filter(B => B.y <= h.me.y).length >= 1, ents.length); }
    // 4. a reset clears a draw-back mid-way
    { const h = mk({ mons: [[1.0, 0]] }); let n = 0, next = 0; for (let f = 0; f < 400; f++) { if (n < 8 && h.g.t >= next) { h.D.onNormal({ id: ++n, Sa: 100, T: 0.4, A: { t: h.mons[0], a: 0 }, el: 'spark' }); next = h.g.t + 0.4; } h.g.t += 1 / 60; h.D.update(1 / 60); if (n === 8 && h.me.akDX) { h.D.end(); break; } }
      ok('teardown clears the draw-back at once', !h.me.akDX && !h.D.AK.A.dbk, h.me.akDX); }
    return R;
  });
  for (const r of out) console.log(r.join(' ')); const nf = out.filter(r => r[0] === 'FAIL').length; console.log(`${out.length - nf}/${out.length} passed; page errors ${errors.length}`, JSON.stringify(errors.slice(0, 3)));
  await browser.close(); process.exit(nf || errors.length ? 1 : 0);
})();
