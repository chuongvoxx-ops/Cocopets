// (v476 HB) The Hollow Moon's bosses in their fights at DPR 3 (390 x 844): the GPU models and their light (window.__AUR_GL = 1 on a software
// rasteriser) or the 2D ones (GL=0); each boss woken, its acts forced in turn, a shot at each tell, a blow, its stuns, its later forms, its death;
// GPU counters (the pass's size, triangles, draw calls, the pose's ms; the frame's FGFX flushes and quads, GL copies, the draw's ms) in the busiest
// moments, and the GPU buffers left after the stage is let go and after a re-entry.
// -> OUT/fight-<gpu|2d>[-low]-<boss>-<n>-<what>.png   usage: HTML=... [GL=0] [LOW=1] [DPR=3] [OUT=dir] node tests/_hb-shots.js tsukimochi
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT ? path.resolve(process.env.OUT) : path.resolve(__dirname, '../shots/v476-HB'); fs.mkdirSync(OUT, { recursive: true });
const gl = process.env.GL !== '0', low = process.env.LOW === '1', dpr = +(process.env.DPR || 3), tag = (gl ? 'gpu' : '2d') + (low ? '-low' : '');
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, hasTouch: true }); page.setDefaultTimeout(1800000); const errs = []; page.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (/MoonTitan|Selenarch|Ylth|MOON3|GLM|Nidhogg GFX|Titan GL|G3D/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 120000 }); await page.waitForTimeout(300);
  await page.evaluate(([gl, low]) => { const P = window.__pp; window.__AUR_GL = gl ? 1 : 0; if (gl) window.__NG_GL = 1; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 82; P.st.dun.best = 130; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library']) P.riftState().seals[id] = 1;
    setInterval(() => { const g = document.getElementById('giftWrap'); if (g && !g.hidden) g.hidden = true; }, 200); if (low) P.st.lowFx = true; try { P.st.gq = 'high'; } catch (e) { } }, [gl, low]);
  const run = secs => page.evaluate(async secs => { const D = window.__pp.arc.game && window.__pp.arc.game._dbg; const t0 = performance.now(); let n = 0; while (performance.now() - t0 < secs * 1000) { await new Promise(r => requestAnimationFrame(r)); n++; if (D && D.me && !D.me.dead) { D.me.hp = D.ST.hp; D.me.mp = 999; } } return n; }, secs);
  const gtime = secs => page.evaluate(async secs => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, w0 = performance.now(); while (D.g.t - g0 < secs && performance.now() - w0 < secs * 8000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; D.me.mp = 999; } } }, secs);
  let k = 0; const shot = async (id, what) => { const f = path.join(OUT, `fight-${tag}-${id}-${String(k++).padStart(2, '0')}-${what}.png`); await page.screenshot({ path: f, timeout: 900000 }); console.log('  shot', path.basename(f)); };
  // the frame's counters over a few frames: the game's draw ms, FGFX flushes and quads, GL copies, the boss's pass
  const perf = n => page.evaluate(async n => { const P = window.__pp, G = P.arc.game, D = G._dbg, F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX, ctx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'), MD = P.FIEND_DEFS[D.F.fiend.id].MODEL;
    let fl = 0; const f0 = F ? F.flush : null; if (F) F.flush = function () { fl++; return f0.apply(this, arguments); };
    const rows = []; for (let i = 0; i < n; i++) { fl = 0; const t0 = performance.now(); G.draw(ctx); const ms = performance.now() - t0; rows.push({ ms, fl, q: F && F.stats ? F.stats.quads : 0 }); await new Promise(r => requestAnimationFrame(r)); }
    if (F) F.flush = f0; const ms = rows.map(r => r.ms).sort((a, b) => a - b), kit = MD && MD.kit ? MD.kit.stats() : null;
    return { frames: n, drawMsMed: +ms[Math.floor(n / 2)].toFixed(1), drawMsMax: +ms[n - 1].toFixed(1), fgfxFlushes: Math.max(...rows.map(r => r.fl)), fgfxQuadsMax: Math.max(...rows.map(r => r.q)), info: MD && MD.info ? MD.info() : null, last: kit && kit.last, perfLine: P.PERF && P.PERF.lines ? null : null }; }, n);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['tsukimochi'];
  const RIFT = 'moon', IDLE = { tsukimochi: 'sit', selenarch: 'hover', ylthmora: 'breathe' };
  const startStage = async idx => { await page.evaluate(idx => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('moon', idx); }, idx);
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1800000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await run(0.3); };
  const buffers = () => page.evaluate(() => { const P = window.__pp, MD = P.FIEND_DEFS.tsukimochi.MODEL; return MD && MD.kit ? { buffers: MD.kit.stats().buffers, pics: MD.kit.stats().pics } : null; });   // (AUR3's kit: every model of every rift's bosses, these included)
  for (const id of ids) { k = 0; const t0 = Date.now();
    const idx = await page.evaluate(([id, R]) => window.__pp.RIFT_BY_ID[R].stages.findIndex(s => s.boss === id), [id, RIFT]); await startStage(idx);
    await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.mons.find(m => m.boss) || D.M.bossAt; D.me.x = b.x + 1; D.me.y = b.y + 7; });
    // (DBG=1, tests only) the fight's live weak points drawn over the frame: a cyan ring of their hit radius and a cross at their ground point
    if (process.env.DBG === '1') await page.evaluate(id => { const P = window.__pp, FD = P.FIEND_DEFS[id], f0 = FD.drawFx;
      FD.drawFx = function (c, FX, m) { const r = f0 ? f0.apply(this, arguments) : undefined; try { const T = FX.Tz(); for (const k in FX.S.weak) { const w = FX.S.weak[k]; if (!w || w.dead) continue; const x = FX.sx(w.x), y = FX.sy(w.y);
        c.save(); c.strokeStyle = '#00FFFF'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, w.r * T, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + 8, y); c.moveTo(x, y - 8); c.lineTo(x, y + 8); c.stroke(); c.fillStyle = '#00FFFF'; c.font = '700 11px sans-serif'; c.fillText('WEAK ' + k, x + 10, y - 10); c.restore(); } } catch (e) { } return r; }; }, id);
    if (id === 'tsukimochi' && process.env.STUN === '1') {   // (STUN=1: the three stuns only: stuck after a leap, cracked after the brew's mortar breaks, exposed after the brood; the carved crescent against the weak point)
      const cres = () => page.evaluate(() => { const P = window.__pp, D = P.arc.game._dbg, b = D.g.boss, MD = P.FIEND_DEFS.tsukimochi.MODEL; try { return MD && MD.cresCheck ? MD.cresCheck(D.FD.FX, b) : null; } catch (e) { return String(e); } });
      const force = act => page.evaluate(async act => { const D = window.__pp.arc.game._dbg, M = D.FD.FX.mem, t0 = performance.now(); while (performance.now() - t0 < 120000) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; const b = D.g.boss; if (!b) continue; if (b.stunT > 0) b.stunT = 0; if (b.act === act) return true; M.nextAct = act; M.hop = null; if (b.act === 'sit') b.actT = 99; if (Math.hypot(D.me.x - b.x, D.me.y - b.y) > 8) { D.me.x = b.x + 2; D.me.y = b.y + 5.5; } } return false; }, act);
      const until = (cond, secs) => page.evaluate(async ([cond, secs]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, f = new Function('D', 'b', 'M', 'return ' + cond), g0 = D.g.t, w0 = performance.now(); while (D.g.t - g0 < secs && performance.now() - w0 < secs * 8000) { if (f(D, b, M)) return true; await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; } return false; }, [cond, secs]);
      await run(0.6); await gtime(6); console.log(' ', id, 'leap', await force('leap')); await until('b.stunT > 0', 12); await gtime(0.6); console.log(' ', id, 'stuck crescent', JSON.stringify(await cres())); await shot(id, 'stun-stuck'); await gtime(1.2); await shot(id, 'stun-stuck-2');
      await page.evaluate(() => { window.__pp.arc.game._dbg.g.boss.stunT = 0; }); await gtime(2.5);
      console.log(' ', id, 'brew', await force('brew')); await until("M.bw && M.bw.state === 'pound'", 10);
      await page.evaluate(() => { const P = window.__pp, D = P.arc.game._dbg, FX = D.FD.FX, W = FX.mem.bw; for (let i = 0; W && i < W.need + 1; i++) P.FIEND_DEFS.tsukimochi.onWeakHit(Object.assign({}, FX, { m: D.g.boss }), 'mortar'); });
      await until("b.stunT > 0 && M.stunKind === 'cracked'", 4); await gtime(0.6); console.log(' ', id, 'cracked crescent', JSON.stringify(await cres())); await shot(id, 'stun-cracked'); await gtime(1.2); await shot(id, 'stun-cracked-2');
      await page.evaluate(() => { window.__pp.arc.game._dbg.g.boss.stunT = 0; }); await gtime(2.5);
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.g.boss; b.hp = b.maxhp * 0.48; }); await until("b.act === 'warren'", 8); await gtime(1.5);
      await page.evaluate(() => { const M = window.__pp.arc.game._dbg.FD.FX.mem; if (M.wr) M.wr.T = 0; }); await until("M.stunKind === 'exposed' && b.stunT > 0", 8); await gtime(0.8); console.log(' ', id, 'exposed crescent', JSON.stringify(await cres())); await shot(id, 'stun-exposed'); await gtime(1.5); await shot(id, 'stun-exposed-2');
      console.log('errors', errs.length, errs.slice(0, 5)); continue; }
    await run(0.6); await shot(id, 'enter'); await gtime(1.4); await shot(id, 'enter-land'); await gtime(4.5); await shot(id, 'awake');
    const force = (act, secs) => page.evaluate(async ([act, secs, idle, id]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem; const t0 = performance.now();
      while (performance.now() - t0 < secs * 1000) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; if (b.stunT > 0) b.stunT = 0; if (b.act === act) return { ok: true, act: b.act };
        if (id === 'selenarch') { M.queue = act; if (b.act === 'rest') { b.act = 'hover'; b.actT = 99; } if (b.act === idle) b.actT = 99; } else if (id === 'ylthmora') { M.nextSig = act; if (b.act === idle) b.actT = 99; } else { M.nextAct = act; M.hop = null; if (b.act === idle) b.actT = 99; }
        if (Math.hypot(D.me.x - b.x, D.me.y - b.y) > 8) { D.me.x = b.x + 2; D.me.y = b.y + 5.5; } }
      return { ok: false, act: b.act }; }, [act, secs, IDLE[id], id]);
    const until = (cond, secs) => page.evaluate(async ([cond, secs]) => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, f = new Function('D', 'b', 'M', 'return ' + cond), g0 = D.g.t, w0 = performance.now(); while (D.g.t - g0 < secs && performance.now() - w0 < secs * 8000) { if (f(D, b, M)) return true; await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; } return false; }, [cond, secs]);
    const settle = () => page.evaluate(async () => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem, w0 = performance.now(); while (performance.now() - w0 < 60000 && (M.sl || M.lp || M.bw || M.mc || M.hop || M.mochi.length || M.waves.length || b.act !== 'sit' || b.stunT > 0)) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; b.stunT = 0; } });
    const settle2 = () => gtime(4); const P = {}; let r;
    if (id === 'tsukimochi') {
      r = await force('pestle', 120); console.log(' ', id, 'pestle', JSON.stringify(r)); await until("M.sl && M.sl.state === 'shown' && M.sl.age - M.sl.t0 > 0.45", 6); await shot(id, 'pestle-lane');
      await until("M.sl && M.sl.state === 'stuck'", 6); await gtime(0.12); await shot(id, 'pestle-stuck'); P.pestle = await perf(6); await settle();
      r = await force('leap', 120); console.log(' ', id, 'leap', JSON.stringify(r)); await until('M.crouch > 0.8', 4); await shot(id, 'leap-crouch');
      await until('M.lp && M.lp.state === "air" && M.lp.tele && M.lp.tele.age > M.lp.tele.t * 0.6', 6); await shot(id, 'leap-shadow');
      await until('b.stunT > 0', 6); await gtime(0.25); await shot(id, 'leap-land-stuck'); P.landing = await perf(6); await gtime(0.9); await shot(id, 'stuck-wave');
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg; D.g.boss.stunT = 0; }); await settle();
      r = await force('brew', 120); console.log(' ', id, 'brew', JSON.stringify(r)); await until("M.bw && M.bw.state === 'pound' && M.bw.pAge > 1.2", 8); await shot(id, 'brew');
      await until('!M.bw', 8); await gtime(0.3); await shot(id, 'brew-splash'); await settle();
      r = await force('mochi', 120); console.log(' ', id, 'mochi', JSON.stringify(r)); await until("M.mochi.some(R => R.state === 'roll')", 6); await gtime(0.35); await shot(id, 'boulders'); P.boulders = await perf(6); await settle();
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.g.boss; D.hitMon(b, 1000, { flat: true, viaProxy: true }); }); await run(0.05); await shot(id, 'hit');
      // the brood (half health): curled into a boulder; then exposed
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.g.boss; b.hp = b.maxhp * 0.48; }); await until("b.act === 'warren'", 6); await gtime(2.5); await shot(id, 'brood'); P.brood = await perf(6);
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, M = D.FD.FX.mem; if (M.wr) { M.wr.T = 0; } }); await until("M.stunKind === 'exposed'", 6); await gtime(0.8); await shot(id, 'exposed');
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg; D.g.boss.stunT = 0; for (const m of D.mons) if (!m.dead && !m.boss) D.hitMon(m, 1e9, { flat: true }); }); await settle();
      // the fall
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.g.boss; b.under = false; D.hitMon(b, 1e12, { flat: true }); }); await run(0.6); await shot(id, 'fall-1'); await run(1.0); await shot(id, 'fall-2'); await run(1.6); await shot(id, 'fall-3');
      const st = await page.evaluate(() => { const D = window.__pp.arc.game._dbg; return { won: D.g.won, banners: D.banners.map(x => x.s) }; }); console.log(' ', id, 'end', JSON.stringify(st));
      await page.waitForFunction(() => window.__pp.arc.state === 'end', null, { timeout: 120000 }).catch(() => {});
    }
    if (id === 'selenarch') {
      for (const [act, cond, w, nm] of [['tilt', 'M.tl && M.tl.t > 0.6', 0.2, 'tilt'], ['pan', "M.panFx.some(F => F && F.st === 'swing' && F.t > F.wait * 0.7)", 0.05, 'pan-swing'], ['sweep', 'M.sw && M.sw.cur && M.sw.cur.t > M.sw.cur.warn * 0.6', 0.05, 'sweep-tell'], ['weigh', "M.weights.some(w => w.st === 'ground')", 0.3, 'weigh']]) {
        r = await force(act, 120); console.log(' ', id, act, JSON.stringify(r)); await until(cond, 8); await gtime(w); await shot(id, nm); if (act === 'pan') { await until("M.panFx.some(F => F && F.st === 'down')", 6); await gtime(0.15); await shot(id, 'pan-slam'); P.pan = await perf(5); } if (act === 'sweep') { await until('M.sw && M.sw.cur && M.sw.cur.rolled && M.sw.cur.r > 6', 6); await shot(id, 'sweep-roll'); } await settle2(); }
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem; b.stunT = 6; M.shut = 0; M.sag = 1; }); await gtime(0.8); await shot(id, 'jammed');
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.g.boss; b.stunT = 0; b.hp = b.maxhp * 0.45; }); await gtime(3); r = await force('invert', 120); console.log(' ', id, 'invert', JSON.stringify(r)); await until('M.inv && M.inv.vol >= 1', 10); await gtime(0.5); await shot(id, 'invert-rain'); P.invert = await perf(5); await settle2();
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.g.boss; b.under = false; D.hitMon(b, 1e12, { flat: true }); }); await run(0.8); await shot(id, 'fall'); }
    if (id === 'ylthmora') {
      for (const [act, cond, w, nm] of [['pull', 'M.pl && M.pl.t > 1.6', 0.1, 'pull'], ['slam', "M.tend.some(tn => tn.st === 'rise')", 0.6, 'slam-tell'], ['sweep', "M.tend.some(tn => tn.kind === 'sweep')", 0.7, 'sweep']]) {
        r = await force(act, 120); console.log(' ', id, act, JSON.stringify(r)); await until(cond, 10); await gtime(w); await shot(id, nm); if (act === 'slam') { await until("M.tend.some(tn => tn.st === 'lie')", 6); await shot(id, 'slam-lie'); P.slam = await perf(5); } await gtime(2); }
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.g.boss; b.hp = b.maxhp * 0.6; }); await gtime(2); r = await force('eclipse', 120); console.log(' ', id, 'eclipse', JSON.stringify(r)); await gtime(2.5); await shot(id, 'eclipse'); P.eclipse = await perf(5);
      await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.g.boss, M = D.FD.FX.mem; b.stunT = 6; M.why = 'tide'; }); await gtime(2.5); await shot(id, 'bared');
    }
    console.log(' ', id, 'perf', JSON.stringify(P));
    console.log(' ', id, 'stats', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  }
  // the GPU buffers left once the rift is left and a new stage made; then the boss stage again, and left again (no accumulation)
  await page.evaluate(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('moon', 0); }); await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1800000 }); await run(1);
  console.log('after a new stage', JSON.stringify(await buffers()));
  const idx0 = await page.evaluate(() => window.__pp.RIFT_BY_ID.moon.stages.findIndex(s => s.boss === 'tsukimochi')); await startStage(idx0); await page.evaluate(() => { const D = window.__pp.arc.game._dbg, b = D.mons.find(m => m.boss) || D.M.bossAt; D.me.x = b.x + 1; D.me.y = b.y + 7; }); await gtime(3);
  console.log('re-entered the boss', JSON.stringify(await buffers()));
  await page.evaluate(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('moon', 0); }); await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1800000 }); await run(1);
  console.log('left again', JSON.stringify(await buffers()));
  console.log('errors', errs.length, errs.slice(0, 8)); await b.close();
})();
