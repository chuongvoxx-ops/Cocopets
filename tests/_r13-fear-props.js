// (R13 Fear props) the Hanging Maw's twenty breakable props.
//   MODE=studio (default): a studio sheet of all twenty models (and the eave, the shishi's jaw) baked by the GPU -> OUT/studio.png
//   MODE=game: into Fear: count the placed types, hit props with a normal attack (a tap on the picture), an area, a swing;
//     drops; revisit (broken stays broken); the 200-counter and the map's tiles untouched; frame time with several breaking at
//     once; screenshots on the floor, the wall, the ceiling (OUT/*.png)
//   HTML=<build> OUT=<dir> [NOGL=1] [LOW=1] [RM=1] /home/claude/work/slot.sh node tests/_r13-fear-props.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13fp', MODE = process.env.MODE || 'studio'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const VW = +(process.env.VW || 390), VH = +(process.env.VH || 844);
  const page = await b.newPage({ viewport: MODE === 'studio' ? { width: 800, height: 600 } : { width: VW, height: VH }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|PROPS|BREAK/i.test(t)) { errors.push('console: ' + t.slice(0, 300)); } } });
  await page.addInitScript(o => { window.__R13_GL = o.nogl ? 0 : 1; window.__R13_NOBUDGET = 1; }, { nogl: !!process.env.NOGL });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  const T0 = Date.now(), lg = s => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s);
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 900000 });
  const M = (f, a) => page.evaluate(f, a);
  if (MODE === 'studio') {
    const PPT = +(process.env.PPT || 150);
    const r = await M(async PPT => { const FP = window.R13_FEAR_PROPS, names = FP.NAMES.concat(['eave']), cells = [], info = {};
      for (let k = 0; k < 60; k++) { let p = null; try { p = FP.studio('taiko', 32); } catch (e) {} if (p && p.gl) break; await new Promise(q => setTimeout(q, 1000)); }
      for (const n of names) { const p = FP.studio(n, PPT); cells.push([n, p]); info[n] = { gl: p.gl, w: p.cv.width, h: p.cv.height, ms: p.ms, tris: p.tris }; }
      const jaw = FP.studio('shishijaw', PPT);
      const NC = 6, cw = Math.max(...cells.map(c => c[1].cv.width)) + 20, chh = Math.max(...cells.map(c => c[1].cv.height)) + 40, NR = Math.ceil(cells.length / NC), cv = document.createElement('canvas'); cv.width = cw * NC; cv.height = chh * NR; const c = cv.getContext('2d');
      c.fillStyle = '#4A3A48'; c.fillRect(0, 0, cv.width, cv.height); for (let y = 0; y < cv.height; y += 40) for (let x = ((y / 40) % 2) * 40; x < cv.width; x += 80) { c.fillStyle = '#433442'; c.fillRect(x, y, 40, 40); }
      c.font = 'bold 18px sans-serif'; c.fillStyle = '#FFF';
      cells.forEach(([n, p], i) => { const x0 = (i % NC) * cw, y0 = Math.floor(i / NC) * chh, A = p.an.foot, ox = x0 + cw / 2 - A[0], oy = y0 + chh - 30 - A[1];
        c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x0 + cw / 2, y0 + chh - 30, 60, 14, 0, 0, 7); c.fill();
        c.drawImage(p.cv, ox + 0, oy + A[1] - A[1]); if (n === 'shishi') c.drawImage(jaw.cv, ox, oy + 18);
        c.fillStyle = '#FFF'; c.fillText(n + (p.gl ? '' : ' (2D)'), x0 + 8, y0 + 22); });
      return { url: cv.toDataURL('image/png'), info }; }, PPT);
    fs.writeFileSync(path.join(OUT, 'studio.png'), Buffer.from(r.url.split(',')[1], 'base64')); lg(JSON.stringify(r.info));
    lg('errors ' + JSON.stringify(errors.slice(0, 6))); await b.close(); process.exit(errors.length ? 1 : 0);
  }
  /* ---- in game ---- */
  await M(low => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours', 'choir', 'threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; }, !!process.env.LOW);
  if (process.env.RM) await M(() => { try { window.reduceMotion = true; } catch (e) {} });
  await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 1; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 1); });
  for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
  lg('loaded');
  await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 8000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) m.frozen = 1e9; if (D.explored) D.explored.fill(1); if (D.revealAll) D.revealAll(); });
  await run(1);
  // 1) the census
  const cen = await M(() => { const FP = window.R13_FEAR_PROPS, L = FP.live, D = window.__pp.arc.game._dbg, cnt = {}; for (const I of L.list) cnt[I.t] = (cnt[I.t] || 0) + 1;
    const surf = {}; for (const I of L.list) { const k = Math.round(I.a / (Math.PI / 2)); surf[k] = (surf[k] || 0) + 1; }
    let walk = 0; const M = D.M; for (let i = 0; i < M.MW * M.MH; i++) if (M.G[i] !== 2 && M.G[i] !== 0) walk++;
    return { types: Object.keys(cnt).length, cnt, total: L.list.length, eaves: L.eaves.length, surf, walk, perTile: +(walk / L.list.length).toFixed(1), extras: D.RES.extra.length, bodies: D.RES.bodies.length, mons: D.mons.length + ((D.g.reserve || []).length), left: D.RIFT.self.mod.goal(), planMs: FP.stats.planMs,
      avoid: (() => { const L2 = window.R13_FEAR_SCENE && window.R13_FEAR_SCENE.live && window.R13_FEAR_SCENE.live.L, a = []; if (L2) { for (const p of L2.lanterns) a.push({ x: p.x, y: p.y, r: 1.0 }); for (const p of L2.cranes) a.push({ x: p.x, y: p.y, r: 1.7 }); for (const p of L2.stalls) a.push({ x: p.x, y: p.y, r: 1.7 }); for (const p of (L2.clutter || [])) a.push({ x: p.x, y: p.y, r: 1.1 }); } return a; })() }; });
  fs.writeFileSync(path.join(OUT, 'avoid.json'), JSON.stringify(cen.avoid)); delete cen.avoid;
  lg('census ' + JSON.stringify(cen));
  const tilesBefore = await M(() => { const D = window.__pp.arc.game._dbg; return Array.from(D.M.G).join(','); });
  // (the 200 counter: the monsters' own deaths only; checked around every prop hit below: the count of dead monsters and the goal move together)
  const kills = () => M(() => { const D = window.__pp.arc.game._dbg; return { goal: D.RIFT.self.mod.goal(), dead: D.mons.filter(m => m.dead && m.r13).length, left: D.RIFT.self.mod.goal() }; });
  const killsBefore = await kills();
  // a still at a few views (the pet put on the floor, the wall, the ceiling; monsters near cleared)
  const at = async (x, y, n, secs) => { await M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; for (const m of D.mons) if (Math.hypot(m.x - x, m.y - y) < 9 && !m.boss) { m.hp = 0; m.dead = true; } }, [x, y]); await run(secs || 1.6); await page.screenshot({ path: `${OUT}/${n}.png` }); };
  const views = (process.env.VIEWS || 'start:9.5,50.5;terrace:37,49;switch:16,41;bellS:38,40;market:12,9;wall:36,8;shelves:50,27').split(';').map(s => { const [n, p] = s.split(':'); const [x, y] = p.split(',').map(Number); return [n, x, y]; });
  for (const [n, x, y] of views) await at(x, y, 'view-' + n);
  // 2) hits: a normal attack (taps on the picture), an area, a swing, on props of every type (one each), on each surface
  const hit = await M(async () => { const FP = window.R13_FEAR_PROPS, L = FP.live, D = window.__pp.arc.game._dbg, X = L.X, me = D.me, out = { tap: [0, 0], area: [0, 0], swing: [0, 0], coins: 0, fail: [] };
    const frame = () => new Promise(r => requestAnimationFrame(r)), wait = async s => { const g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 8000) { await frame(); me.hp = D.ST.hp; } };
    const coins0 = D.picks.filter(p => p.kind === 'coin').length; let coinsSeen = 0;
    const seen = {}, list = L.list.filter(I => { if (seen[I.t]) return false; seen[I.t] = 1; return true; });
    // (one more on the wall / the ceiling)
    for (const q of [1, 2, 3]) { const I = L.list.find(I => !I.st && Math.round(I.a / (Math.PI / 2)) % 4 === q % 4 && !list.includes(I)); if (I) list.push(I); }
    let k = 0;
    for (const I of list) { const e = I.e, how = ['tap', 'area', 'swing'][k++ % 3]; out[how][1]++;
      const up = [Math.sin(I.a), -Math.cos(I.a)], side = [Math.cos(I.a), Math.sin(I.a)], h = FP.TYPES[I.t].ext[1];
      // the pet beside it on its surface (2 tiles along the surface, on the floor), else on any floor near
      let px = I.x + side[0] * 2.2, py = I.y + side[1] * 2.2; if (!D.walkAt(Math.floor(px), Math.floor(py))) { px = I.x - side[0] * 2.2; py = I.y - side[1] * 2.2; } if (!D.walkAt(Math.floor(px), Math.floor(py))) { px = I.x; py = I.y; }
      me.x = px; me.y = py; me.vx = me.vy = 0; await wait(0.5);
      const g0 = D.RIFT.self.mod.goal(), d0 = D.mons.filter(m => m.dead).length;
      for (let n = 0; n < 40 && !e.broken; n++) {
        if (how === 'tap') { const cx = I.x + up[0] * h * 0.5, cy = I.y + up[1] * h * 0.5, sx = X.sx(cx), sy = X.sy(cy), ra = D.g.roll.a, W = X.W(), H = X.H(), ca = Math.cos(-ra), sa = Math.sin(-ra), dx = sx - W / 2, dy = sy - H / 2; D.tapAt(W / 2 + dx * ca - dy * sa, H / 2 + dx * sa + dy * ca); }
        else if (how === 'area') { D.RES.areaHit(e.x, e.y - 0.3, 1.2, 50, { el: 'fire', src: 'strong' }); }
        else { const ang = Math.atan2(e.y - 0.45 - me.y, e.x - me.x); D.RES.arcHit(me.x, me.y, 3.0, ang, 1.2, 'gold', 1); }
        await wait(0.3); }
      if (how !== 'tap' && (D.RIFT.self.mod.goal() !== g0 || D.mons.filter(m => m.dead).length !== d0)) out.counter = (out.counter || 0) + 1;   // (an area / a swing on a prop touches no monster: the goal must not move)
      if (e.broken) out[how][0]++; else out.fail.push(I.t + '@' + I.x.toFixed(1) + ',' + I.y.toFixed(1) + ' a' + I.a.toFixed(2) + ' ' + how + ' hp' + e.hp);
      coinsSeen = Math.max(coinsSeen, D.picks.filter(p => p.kind === 'coin').length - coins0); }
    await wait(1.2);
    out.coins = coinsSeen; out.broken = L.list.filter(I => I.st).length; out.stats = { breaks: FP.stats.breaks, viaFx: FP.stats.viaFx, local: FP.stats.local, hits: FP.stats.hits, shards: FP.stats.shards }; return out; });
  lg('hits ' + JSON.stringify(hit));
  // 3) the tiles and the counter untouched
  const tilesAfter = await M(() => Array.from(window.__pp.arc.game._dbg.M.G).join(','));
  const killsAfter = await kills();
  lg(`tiles unchanged: ${tilesBefore === tilesAfter}; counter before ${JSON.stringify(killsBefore)} after ${JSON.stringify(killsAfter)}; props' area/swing hits that moved the counter: ${hit.counter || 0}`);
  // 4) revisit: walk away (out of sight) and back: the broken stay broken, the drawn list skips them
  const rv = await M(async () => { const FP = window.R13_FEAR_PROPS, L = FP.live, D = window.__pp.arc.game._dbg, me = D.me, b0 = L.list.filter(I => I.st).map(I => I.id); const I0 = L.list.find(I => I.st);
    const frame = () => new Promise(r => requestAnimationFrame(r)), wait = async s => { const g0 = D.g.t; while (D.g.t - g0 < s) { await frame(); me.hp = D.ST.hp; } };
    me.x = 66; me.y = 31; await wait(1.0); me.x = I0.x + 1.5; me.y = I0.y; await wait(1.0);
    const b1 = L.list.filter(I => I.st).map(I => I.id); return { before: b0.length, after: b1.length, same: b0.every(i => b1.includes(i)), extrasBroken: D.RES.extra.filter(e => e.kind === 'r13fprop' && e.broken).length, fx: FP.fxCount() }; });
  lg('revisit ' + JSON.stringify(rv));
  // 5) frame time in a crowded view, several breaking at once (an area over a cluster), on the floor and on the ceiling
  // (the most crowded view: the standing prop with most standing props within 6 tiles, on the floor / on the ceiling or wall)
  const crowd = q => M(q => { const L = window.R13_FEAR_PROPS.live, st = L.list.filter(I => !I.st && (q ? Math.round(I.a / (Math.PI / 2)) % 4 !== 0 : Math.abs(I.a) < 0.01)); let best = null, bn = -1; for (const I of st) { const n = L.list.filter(J => !J.st && Math.hypot(J.x - I.x, J.y - I.y) < 6).length; if (n > bn) { bn = n; best = I; } } return best ? [best.x, best.y + (q ? 0 : 1.2), bn] : [37, 48, 0]; }, q);
  const perf = async (label, x, y, brk, hide) => { const r = await M(async ([x, y, brk, hide]) => { const FP = window.R13_FEAR_PROPS, L = FP.live, D = window.__pp.arc.game._dbg, me = D.me; window.__R13_PROPS_HIDE = hide ? 1 : 0; me.x = x; me.y = y; me.vx = me.vy = 0;
      const frame = () => new Promise(r => requestAnimationFrame(r)); for (let i = 0; i < 40; i++) { await frame(); me.hp = D.ST.hp; }
      const near = L.list.filter(I => !I.st && Math.hypot(I.x - x, I.y - y) < 7); let nb = 0;
      if (brk) for (const I of near.slice(0, 6)) { I.e.hp = 1; D.RES.hitProp(I.e, 'gold', 1); nb++; }
      const ts = []; let last = performance.now(), mx = { shards: 0, chips: 0, rollers: 0, fx: 0 }, d0 = FP.stats.drawn, dm0 = FP.stats.drawMs, um0 = FP.stats.updMs, bx = 0; for (let i = 0; i < 40; i++) { await frame(); me.hp = D.ST.hp; const t = performance.now(); ts.push(t - last); last = t; const f = FP.fxCount(); for (const k in mx) mx[k] = Math.max(mx[k], f[k]); if (window.BREAK_FX) bx = Math.max(bx, window.BREAK_FX.stats().shards); } ts.sort((a, b) => a - b);
      window.__R13_PROPS_HIDE = 0; return { near: near.length, broke: nb, med: +ts[20].toFixed(1), p90: +ts[36].toFixed(1), fxMax: mx, drawnPerFrame: +((FP.stats.drawn - d0) / 40).toFixed(1), propsDrawMs: +((FP.stats.drawMs - dm0) / 40).toFixed(2), propsUpdMs: +((FP.stats.updMs - um0) / 40).toFixed(3), breakFxShardsMax: bx, bfx: window.BREAK_FX ? window.BREAK_FX.stats() : null }; }, [x, y, brk, hide]); lg('perf ' + label + ' ' + JSON.stringify(r)); return r; };
  for (const q of [0, 1]) { let [x, y, n] = await crowd(q); lg('crowd ' + (q ? 'up' : 'floor') + ' ' + x.toFixed(1) + ',' + y.toFixed(1) + ' n=' + n);
    await perf((q ? 'up' : 'floor') + '-hidden', x, y, false, true); await perf((q ? 'up' : 'floor') + '-idle', x, y, false, false); await page.screenshot({ path: `${OUT}/crowd-${q ? 'up' : 'floor'}.png` });
    await perf((q ? 'up' : 'floor') + '-break6', x, y, true, false);
    { const [x2, y2, n2] = await crowd(q); lg('crowd2 ' + n2); await M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; }, [x2, y2]); await run(0.6); await page.screenshot({ path: `${OUT}/crowd2-${q ? 'up' : 'floor'}.png` }); x = x2; y = y2; }
    await M(([x, y]) => { const D = window.__pp.arc.game._dbg, L = window.R13_FEAR_PROPS.live; D.me.x = x; D.me.y = y; for (const I of L.list.filter(I => !I.st && Math.hypot(I.x - x, I.y - y) < 7).slice(0, 6)) { I.e.hp = 1; D.RES.hitProp(I.e, 'gold', 1); } }, [x, y]);
    await run(0.3); await page.screenshot({ path: `${OUT}/breaking-${q ? 'up' : 'floor'}-a.png` }); await run(0.35); await page.screenshot({ path: `${OUT}/breaking-${q ? 'up' : 'floor'}-b.png` });
    await perf((q ? 'up' : 'floor') + '-after', x, y, false, false); }
  lg('errors ' + JSON.stringify(errors.slice(0, 6)));
  await b.close(); process.exit(errors.length || hit.fail.length || tilesBefore !== tilesAfter ? 1 : 0);
})();
