// (v614 MI) Michael's in-dungeon footprint beside Jörmungandr's: each summoned alone in the same dungeon at the same form (L7), GL forced on both,
// the body re-drawn on a transparent canvas with the frame's own transform and its lit pixels' box measured over idle / claw / roar / charge frames
// (MICH_GL.bounds() too); then both summoned together (the leo|aquarius pair) for a still at fight size. Software GL: shapes only.
// usage: HTML=test.html OUT=/dir node tests/_michael-size.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/misize'; fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--allow-file-access-from-files'] });
  const open = async (EQ, RES) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.__NG_GL = 1; window.__JM_GL = 1; window.__MI_GLHQ = 1; window.__JM_GLHQ = 1; let sd = 4242; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; });
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 900000 });
  await page.evaluate(([eq, res]) => { const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = eq; P.st.animas.res = res; if (res) { P.st.stage = Math.max(P.st.stage || 1, 6); (P.st.others || []).forEach(o => { o.stage = Math.max(o.stage || 1, 6); }); } P.dun.startDungeon(3, 5); }, [EQ, RES]);
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 900000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 900000 });
  await page.evaluate(() => { const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false; for (let k = 0; k < 30; k++) G.update(1 / 30);
    D.SKIP.fog = true; D.g.intro = 0; D.god = true;
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null, bs = -1;
    for (let k = 0; k < 9000; k++) { const sx = me.x + (Math.random() - 0.5) * 70, sy = me.y + (Math.random() - 0.5) * 70; let n = 0; for (let dx = -6; dx <= 6; dx++) for (let dy = -5; dy <= 5; dy++) if (W(sx + dx, sy + dy)) n++; if (n > bs) { bs = n; best = { x: sx, y: sy }; } if (n >= 143) break; }
    if (best) { me.x = best.x; me.y = best.y + 1.6; }
    const LS = [[3.2, -1.4], [4.2, -0.6], [3.6, 0.6], [4.8, 1.2], [-3.4, -0.4], [-4.0, 0.8]], mons = D.mons.filter(m => !m.boss).slice(0, 6); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    const place = () => mons.forEach((m, i) => Object.assign(m, { dead: false, x: me.x + LS[i][0], y: me.y + LS[i][1], hx: me.x + LS[i][0], hy: me.y + LS[i][1], hp: 1e9, maxhp: 1e9, spd: 0, atkCd: 99, dmg: 0 }));
    const ctx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'), off = document.createElement('canvas'); off.width = ctx.canvas.width; off.height = ctx.canvas.height; const oc = off.getContext('2d');
    const BOX = { on: false, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, meas = () => { const d = oc.getImageData(0, 0, off.width, off.height).data, w = off.width; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 70 && Math.max(d[i], d[i + 1], d[i + 2]) > 70) { const p = i >> 2, x = p % w, y = (p / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } if (x1 > x0) { BOX.x0 = Math.min(BOX.x0, x0); BOX.y0 = Math.min(BOX.y0, y0); BOX.x1 = Math.max(BOX.x1, x1); BOX.y1 = Math.max(BOX.y1, y1); BOX.w = Math.max(BOX.w || 0, x1 - x0); BOX.h = Math.max(BOX.h || 0, y1 - y0); } };
    const redraw = (f, c, args) => { if (!BOX.on) return; const T = c.getTransform(); oc.setTransform(1, 0, 0, 1, 0, 0); oc.clearRect(0, 0, off.width, off.height); oc.setTransform(T); BOX.on = false; try { f.apply(null, [oc].concat(Array.from(args).slice(1))); } catch (e) {} BOX.on = true; meas(); };
    const MG = window.MICH_GL || MICH_GL, JG = window.JORM_GL || JORM_GL, md = MG.draw, jd = JG.drawAnima;
    MG.draw = function (c) { const r = md.apply(this, arguments); if (r && c !== oc) redraw(md, c, arguments); return r; }; JG.drawAnima = function (c) { const r = jd.apply(this, arguments); if (r && c !== oc) redraw(jd, c, arguments); return r; };
    const step = sec => { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { G.update(1 / 30); for (const m of mons) { m.x = m.hx; m.y = m.hy; m.atkCd = 99; } me.hp = D.ST.hp; D.eshots.length = 0; } };
    window.__SZ = { oc, G, D, AN, me, ctx, BOX, step, place, MG, sleep: ms => new Promise(r => setTimeout(r, ms)) }; });
    return page; };
  const errors = [], R = {};
  for (const id of ['leo', 'aquarius']) {
    const page = await open(id, null);
    R[id] = await page.evaluate(async id => { const { G, D, AN, me, ctx, BOX, step, place, MG, sleep } = window.__SZ; AN.stop(); AN.kit.main.k = 3; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); D.g.zoomP = 1; place(); AN.summon();
      for (let i = 0; i < 30; i++) { step(0.3); await sleep(5); } const a = AN.S.list[0], M = id === 'leo' ? AN.mi : AN.jr, ab = a.mi || a.jr; ab.gap = 1e9; if (ab.act) M.interrupt(a); a.life = 25; a.x = me.x - 1.6; a.y = me.y - 1.2;
      const out = {}; const win = async (name, prep, sec) => { BOX.on = false; Object.assign(BOX, { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, w: 0, h: 0 }); if (prep) prep(); let t = 0, mb = null; while (t < sec) { step(0.1); t += 0.1; BOX.on = true; G.draw(ctx); BOX.on = false; if (id === 'leo' && a.miS && a.miS._mi) { const b = MG.bounds(a.miSz, a.miS); if (!mb || b.x1 - b.x0 > mb.x1 - mb.x0) mb = b; } await sleep(1); }
        try { out[name + 'Img'] = document.querySelector('canvas') && window.__SZ.oc ? window.__SZ.oc.canvas.toDataURL() : null; } catch (e) {}
        out[name] = { w: BOX.w, h: BOX.h, wFrac: +(BOX.w / ctx.canvas.width).toFixed(2), bounds: mb ? { w: Math.round(mb.x1 - mb.x0), h: Math.round(mb.y1 - mb.y0) } : null }; };
      await win('idle', null, 1.5);
      const P1 = id === 'leo' ? ['claw', 'roar', 'charge'] : ['lance', 'curr', 'bind']; for (const k of P1) await win(k, () => { ab.gap = 1e9; if (ab.act) M.interrupt(a); M.cast(a, k); }, 2.0);
      ab.gap = 0; return out; }, id);
    for (const k of Object.keys(R[id])) if (k.endsWith('Img')) { if (R[id][k]) fs.writeFileSync(OUT + '/' + id + '-' + k.slice(0, -3) + '.png', Buffer.from(R[id][k].split(',')[1], 'base64')); delete R[id][k]; }
    console.log(id, JSON.stringify(R[id])); await page.close();
  }
  // both at once, at fight size, for the still (the leo|aquarius pair)
  const page = await open('leo', 'aquarius');
  const pair = await page.evaluate(async () => { const { G, D, AN, me, ctx, step, place, sleep } = window.__SZ; AN.stop(); AN.kit.main.k = 3; if (AN.kit.res) AN.kit.res.k = 3; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); D.g.zoomP = 1; place(); AN.summon();
    for (let i = 0; i < 30; i++) { step(0.3); await sleep(5); } for (const a of AN.S.list) { const ab = a.mi || a.jr; a.life = 25; ab.gap = 1e9; } const L = AN.S.list.map(a => a.id); const m = AN.S.list.find(a => a.id === 'leo'), j = AN.S.list.find(a => a.id === 'aquarius'); step(1.0); if (m) { m.x = me.x - 1.9; m.y = me.y - 1.3; } if (j) { j.x = me.x + 1.9; j.y = me.y - 1.3; } step(1 / 30); G.draw(ctx); return L; });
  await page.screenshot({ path: OUT + '/pair-fight.png' }); console.log('pair', JSON.stringify(pair), OUT + '/pair-fight.png');
  console.log('errors', JSON.stringify(errors.slice(0, 5))); await browser.close(); })();
